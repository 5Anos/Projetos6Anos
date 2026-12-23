import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Download,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from "lucide-react";
import { ClassTabs } from "./components/ClassTabs";
import {
  CLASS_COLLECTIONS,
  getClassCollection,
  parseClassId,
  PT_PT_VOICE_STYLE,
  type ClassId,
} from "./data/videoSlides";
import { formatTimecode } from "./utils/animationTimeline";
import { resolvePublicAssetUrl } from "./utils/assetUrl";
import {
  extractSpeechEnvelope,
  resolveSlideCutPoints,
  sampleSpeechEnergy,
  sliceAudioBuffer,
  trimAudioSegmentBounds,
  type SpeechAudioProfile,
} from "./utils/audioSplit";
import { EcoAudioEngine, type TimedVoiceClip } from "./utils/audioEngine";
import {
  createLoadedSlideAsset,
  MultiSlideRenderer,
  type LoadedSlideAsset,
} from "./utils/multiSlideRenderer";
import {
  computeSequenceLayout,
  computeSlideDurationForVoice,
  estimateDefaultSlideDurations,
  getSequenceFrameState,
} from "./utils/multiSlideTimeline";
import { extractPosterAssets } from "./utils/posterSprites";
import {
  startCanvasAudioRecording,
  triggerBlobDownload,
  type ActiveVideoRecorder,
} from "./utils/videoExporter";

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error(`Não foi possível carregar o cartaz: ${url}`));
    img.src = url;
  });
}

type CachedClassAudio = {
  buffers: Array<AudioBuffer | null>;
  speechProfiles: Array<SpeechAudioProfile | null>;
  durations: number[];
  loadedCount: number;
};


function readInitialClassId(): ClassId {
  if (typeof window === "undefined") return "6A";
  const params = new URLSearchParams(window.location.search);
  return parseClassId(params.get("turma"));
}

export default function App() {
  const [activeClassId, setActiveClassId] = useState<ClassId>(readInitialClassId);

  const activeCollection = useMemo(
    () => getClassCollection(activeClassId),
    [activeClassId]
  );
  const activeSlides = activeCollection.slides;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<MultiSlideRenderer | null>(null);
  const slideAssetsRef = useRef<LoadedSlideAsset[]>([]);
  const assetsCacheRef = useRef<Map<ClassId, LoadedSlideAsset[]>>(new Map());
  const audioCacheRef = useRef<Map<ClassId, CachedClassAudio>>(new Map());
  const audioEngineRef = useRef<EcoAudioEngine | null>(null);
  const voiceBuffersRef = useRef<Array<AudioBuffer | null>>([]);
  const speechProfilesRef = useRef<Array<SpeechAudioProfile | null>>([]);
  const recorderRef = useRef<ActiveVideoRecorder | null>(null);
  const rafRef = useRef<number | null>(null);
  const autostartConsumedRef = useRef(false);

  const [isAssetsReady, setIsAssetsReady] = useState(false);
  const [assetError, setAssetError] = useState<string | null>(null);
  const [isAudioLoading, setIsAudioLoading] = useState(true);
  const [audioLoadedCount, setAudioLoadedCount] = useState(0);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [audioRetryNonce, setAudioRetryNonce] = useState(0);

  const [slideDurations, setSlideDurations] = useState<number[]>(() =>
    estimateDefaultSlideDurations(activeSlides)
  );

  const layout = useMemo(
    () => computeSequenceLayout(slideDurations, activeSlides),
    [slideDurations, activeSlides]
  );
  const duration = layout.totalDuration;

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [hasStartedOnce, setHasStartedOnce] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportError, setExportError] = useState<string | null>(null);

  const currentTimeRef = useRef(currentTime);
  currentTimeRef.current = currentTime;

  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  const hasStartedOnceRef = useRef(hasStartedOnce);
  hasStartedOnceRef.current = hasStartedOnce;

  const isExportingRef = useRef(isExporting);
  isExportingRef.current = isExporting;

  const layoutRef = useRef(layout);
  layoutRef.current = layout;

  const activeCollectionRef = useRef(activeCollection);
  activeCollectionRef.current = activeCollection;

  const syncVoiceClipsToEngine = useCallback(() => {
    const engine = audioEngineRef.current;
    if (!engine) return;
    const currentLayout = layoutRef.current;
    const clips: TimedVoiceClip[] = [];
    currentLayout.segments.forEach((seg, idx) => {
      const buf = voiceBuffersRef.current[idx];
      if (buf) {
        clips.push({
          id: seg.slideId,
          startTime: seg.voiceStartTime,
          buffer: buf,
        });
      }
    });
    engine.setVoiceClips(clips);
  }, []);

  const paintFrame = useCallback((timeSec: number, showInitialPoster = false) => {
    const canvas = canvasRef.current;
    const renderer = rendererRef.current;
    const slides = slideAssetsRef.current;
    if (!canvas || !renderer || slides.length === 0) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const currentLayout = layoutRef.current;

    if (showInitialPoster) {
      const firstSeg = currentLayout.segments[0];
      const settledDuration = firstSeg ? firstSeg.duration : 9;
      renderer.renderFrame(
        ctx,
        slides,
        {
          slideIndex: 0,
          localTime: settledDuration * 0.62,
          localDuration: settledDuration,
          localProgress: 0.62,
          previousSlideIndex: null,
          transitionProgress: 1,
          transitionType: firstSeg?.transitionType ?? "organicDissolve",
        },
        null,
        false,
        {
          intensity: "cinematografica",
          speechProfiles: speechProfilesRef.current,
        }
      );
      return;
    }

    const seqState = getSequenceFrameState(currentLayout, timeSec);
    renderer.renderFrame(ctx, slides, seqState, null, false, {
      intensity: "cinematografica",
      speechProfiles: speechProfilesRef.current,
    });
  }, []);

  const stopPlayback = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    audioEngineRef.current?.stopPlayback();
    setIsPlaying(false);
  }, []);

  // Init audio engine and offscreen renderer once
  useEffect(() => {
    audioEngineRef.current = new EcoAudioEngine();
    rendererRef.current = new MultiSlideRenderer(720, 1018);

    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
      recorderRef.current?.cancel();
      audioEngineRef.current?.dispose();
    };
  }, []);

  // Sync mute state
  useEffect(() => {
    audioEngineRef.current?.setMix(
      isMuted
        ? { voiceVolume: 0, sfxVolume: 0, musicVolume: 0 }
        : { voiceVolume: 1, sfxVolume: 0.65, musicVolume: 0.3 }
    );
  }, [isMuted]);

  // Keep engine voice clip start times synced whenever layout updates
  useEffect(() => {
    syncVoiceClipsToEngine();
  }, [layout, syncVoiceClipsToEngine]);

  // Load poster images for the active class (with instant per-class cache)
  useEffect(() => {
    let cancelled = false;
    const collection = getClassCollection(activeClassId);
    const slides = collection.slides;

    const cachedAssets = assetsCacheRef.current.get(activeClassId);
    if (cachedAssets) {
      slideAssetsRef.current = cachedAssets;
      setAssetError(null);
      setIsAssetsReady(true);
      paintFrame(0, true);
      return;
    }

    slideAssetsRef.current = [];
    setIsAssetsReady(false);
    setAssetError(null);

    async function loadClassSlides() {
      try {
        const images = await Promise.all(
          slides.map((slide) => loadImage(resolvePublicAssetUrl(slide.imageUrl)))
        );
        if (cancelled) return;

        const loadedAssets = slides.map((config, idx) => {
          const img = images[idx];
          const poster1Assets =
            config.animationMode === "poster1-sprites"
              ? extractPosterAssets(img, 720)
              : undefined;
          return createLoadedSlideAsset(config, img, poster1Assets);
        });

        assetsCacheRef.current.set(activeClassId, loadedAssets);
        slideAssetsRef.current = loadedAssets;
        setIsAssetsReady(true);
        paintFrame(0, true);
      } catch (err) {
        if (!cancelled) {
          setAssetError(
            err instanceof Error
              ? err.message
              : "Não foi possível carregar os cartazes dos alunos."
          );
        }
      }
    }

    void loadClassSlides();
    return () => {
      cancelled = true;
    };
  }, [activeClassId, paintFrame]);

  // Fetch & decode PT-PT voiceover for the active class (with instant per-class cache)
  useEffect(() => {
    let cancelled = false;
    const collection = getClassCollection(activeClassId);
    const slides = collection.slides;

    const cachedAudio = audioCacheRef.current.get(activeClassId);
    if (cachedAudio && audioRetryNonce === 0) {
      voiceBuffersRef.current = cachedAudio.buffers;
      speechProfilesRef.current = cachedAudio.speechProfiles;
      const nextLayout = computeSequenceLayout(cachedAudio.durations, slides);
      layoutRef.current = nextLayout;
      setSlideDurations(cachedAudio.durations);
      setAudioLoadedCount(cachedAudio.loadedCount);
      setAudioError(null);
      setIsAudioLoading(false);

      const clips: TimedVoiceClip[] = [];
      nextLayout.segments.forEach((seg, idx) => {
        const buf = cachedAudio.buffers[idx];
        if (buf) {
          clips.push({
            id: seg.slideId,
            startTime: seg.voiceStartTime,
            buffer: buf,
          });
        }
      });
      audioEngineRef.current?.setVoiceClips(clips);
      return;
    }

    const defaultDurs = estimateDefaultSlideDurations(slides);
    const initialLayout = computeSequenceLayout(defaultDurs, slides);
    layoutRef.current = initialLayout;
    setSlideDurations(defaultDurs);
    voiceBuffersRef.current = slides.map(() => null);
    speechProfilesRef.current = slides.map(() => null);
    audioEngineRef.current?.setVoiceClips([]);

    async function loadClassAudio() {
      setIsAudioLoading(true);
      setAudioError(null);
      setAudioLoadedCount(0);

      const decodedBuffers: Array<AudioBuffer | null> = slides.map(() => null);
      const decodedProfiles: Array<SpeechAudioProfile | null> = slides.map(
        () => null
      );
      const decodedDurations: Array<number | null> = slides.map(() => null);
      let loadedSlides = 0;
      let firstError: string | null = null;

      try {
        let batchBuffer: AudioBuffer | undefined;

        if (collection.prebuiltAudioUrl) {
          try {
            const preRes = await fetch(
              resolvePublicAssetUrl(collection.prebuiltAudioUrl)
            );
            if (preRes.ok) {
              const arrBuf = await preRes.arrayBuffer();
              if (cancelled) return;
              batchBuffer =
                await audioEngineRef.current?.decodeAudioArrayBuffer(arrBuf);
            }
          } catch {
            // Fall through to live /api/tts synthesis
          }
        }

        if (!batchBuffer) {
          const combinedText = slides
            .map((s) => s.ptNarration.trim())
            .join("\n\n");
          const res = await fetch("/api/tts", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              text: combinedText,
              voice: "Kore",
              style: `${PT_PT_VOICE_STYLE}. Fazer uma breve pausa natural entre cada parágrafo.`,
            }),
          });
          const data = (await res.json().catch(() => ({}))) as {
            audioBase64?: string;
            error?: string;
          };
          if (!res.ok || !data.audioBase64) {
            throw new Error(
              data.error ||
                "Não foi possível gerar o áudio em Português de Portugal."
            );
          }
          if (cancelled) return;

          batchBuffer = await audioEngineRef.current?.decodeVoiceBase64(
            data.audioBase64
          );
        }

        if (cancelled || !batchBuffer) return;

        const channelData = batchBuffer.getChannelData(0);
        const weights = slides.map((s) => Math.max(20, s.ptNarration.length));
        const cuts = resolveSlideCutPoints(
          channelData,
          batchBuffer.sampleRate,
          weights,
          collection.prebuiltAudioCuts
        );

        slides.forEach((_slide, idx) => {
          const trimmed = trimAudioSegmentBounds(
            channelData,
            batchBuffer.sampleRate,
            cuts[idx],
            cuts[idx + 1]
          );
          const segBuf = sliceAudioBuffer(
            batchBuffer,
            trimmed.startSec,
            trimmed.endSec
          );
          const speechProfile = extractSpeechEnvelope(
            segBuf.getChannelData(0),
            segBuf.sampleRate,
            48
          );
          decodedBuffers[idx] = segBuf;
          decodedProfiles[idx] = speechProfile;
          decodedDurations[idx] = segBuf.duration;
          voiceBuffersRef.current[idx] = segBuf;
          speechProfilesRef.current[idx] = speechProfile;
        });

        loadedSlides = slides.length;
        if (!cancelled) {
          setAudioLoadedCount(loadedSlides);
        }
      } catch (err) {
        firstError =
          err instanceof Error ? err.message : "Erro ao carregar o áudio.";
      }

      if (cancelled) return;

      const finalDurations = decodedDurations.map((d, idx) => {
        if (d !== null && d > 0.5) {
          return computeSlideDurationForVoice(d, idx);
        }
        return defaultDurs[idx];
      });

      const nextLayout = computeSequenceLayout(finalDurations, slides);
      layoutRef.current = nextLayout;
      setSlideDurations(finalDurations);

      const clips: TimedVoiceClip[] = [];
      nextLayout.segments.forEach((seg, idx) => {
        const buf = decodedBuffers[idx];
        if (buf) {
          clips.push({
            id: seg.slideId,
            startTime: seg.voiceStartTime,
            buffer: buf,
          });
        }
      });
      audioEngineRef.current?.setVoiceClips(clips);

      if (clips.length === slides.length) {
        audioCacheRef.current.set(activeClassId, {
          buffers: decodedBuffers,
          speechProfiles: decodedProfiles,
          durations: finalDurations,
          loadedCount: loadedSlides,
        });
      }

      if (firstError && clips.length === 0) {
        setAudioError(firstError);
      } else if (firstError && clips.length < slides.length) {
        setAudioError(
          `Alguns excertos de voz não foram carregados (${clips.length}/${slides.length}).`
        );
      }

      setIsAudioLoading(false);
    }

    void loadClassAudio();
    return () => {
      cancelled = true;
    };
  }, [activeClassId, audioRetryNonce]);

  // Live ambient preview animation before first click so the active class video is visibly alive
  useEffect(() => {
    if (!isAssetsReady || isPlaying) return;

    if (hasStartedOnce) {
      paintFrame(currentTime, false);
      return;
    }

    let idleRaf: number | null = null;
    const startPerf = performance.now();
    let lastDraw = 0;
    const previewCycleSec = 6.5;

    const tickIdle = (now: number) => {
      if (now - lastDraw >= 40) {
        lastDraw = now;
        const cyclePhase =
          (((now - startPerf) / 1000) % previewCycleSec) / previewCycleSec;
        const wave = 0.5 - 0.5 * Math.cos(cyclePhase * Math.PI * 2);
        const previewProgress = 0.56 + wave * 0.28;
        const firstSegDur = layoutRef.current.segments[0]?.duration ?? 9;
        const previewTime = previewProgress * firstSegDur;
        const canvas = canvasRef.current;
        const renderer = rendererRef.current;
        const slides = slideAssetsRef.current;
        if (canvas && renderer && slides.length > 0) {
          const ctx = canvas.getContext("2d");
          if (ctx) {
            renderer.renderFrame(
              ctx,
              slides,
              {
                slideIndex: 0,
                localTime: previewTime,
                localDuration: firstSegDur,
                localProgress: previewProgress,
                previousSlideIndex: null,
                transitionProgress: 1,
                transitionType:
                  layoutRef.current.segments[0]?.transitionType ??
                  "organicDissolve",
              },
              null,
              false,
              {
                intensity: "cinematografica",
                speechProfiles: speechProfilesRef.current,
              }
            );
          }
        }
      }
      idleRaf = window.requestAnimationFrame(tickIdle);
    };

    idleRaf = window.requestAnimationFrame(tickIdle);
    return () => {
      if (idleRaf !== null) {
        window.cancelAnimationFrame(idleRaf);
      }
    };
  }, [
    activeClassId,
    isAssetsReady,
    isPlaying,
    currentTime,
    hasStartedOnce,
    layout,
    paintFrame,
  ]);

  const handleSelectClass = useCallback(
    (nextClassId: ClassId) => {
      if (nextClassId === activeClassId || isExportingRef.current) return;
      stopPlayback();
      recorderRef.current?.cancel();
      recorderRef.current = null;
      rendererRef.current?.resetCache();

      currentTimeRef.current = 0;
      hasStartedOnceRef.current = false;
      setCurrentTime(0);
      setActiveSlideIndex(0);
      setHasStartedOnce(false);
      setExportError(null);
      setAudioRetryNonce(0);
      setActiveClassId(nextClassId);

      try {
        const url = new URL(window.location.href);
        url.searchParams.set("turma", nextClassId);
        window.history.replaceState(null, "", url.toString());
      } catch {
        // Ignore history restrictions in sandboxed iframes
      }
    },
    [activeClassId, stopPlayback]
  );

  const finishExport = useCallback(async () => {
    const recorder = recorderRef.current;
    recorderRef.current = null;
    if (!recorder) {
      setIsExporting(false);
      return;
    }
    try {
      const blob = await recorder.stop();
      triggerBlobDownload(blob, activeCollectionRef.current.exportFileName);
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : "Erro ao guardar o vídeo."
      );
    } finally {
      setIsExporting(false);
      setExportProgress(0);
    }
  }, []);

  const playFrom = useCallback(
    (startSec: number, forExport = false) => {
      if (slideAssetsRef.current.length === 0) return;
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }

      const totalDur = layoutRef.current.totalDuration;
      const clampedStart = Math.max(
        0,
        Math.min(startSec, Math.max(0, totalDur - 0.05))
      );
      currentTimeRef.current = clampedStart;
      hasStartedOnceRef.current = true;
      setCurrentTime(clampedStart);
      setHasStartedOnce(true);
      setIsPlaying(true);

      syncVoiceClipsToEngine();
      audioEngineRef.current?.startPlayback(clampedStart, 1);

      const startPerf = performance.now();
      let fallbackStartPerf: number | null = null;
      let lastCommit = startPerf;

      const tick = (now: number) => {
        const engineTime = audioEngineRef.current?.getPlaybackTime();
        let nextTime: number;
        if (engineTime !== null && engineTime !== undefined) {
          nextTime = Math.max(clampedStart, engineTime);
        } else {
          // Wait briefly for AudioContext.resume() before falling back to wall clock (e.g. headless browser)
          const waitedMs = now - startPerf;
          if (waitedMs < 250) {
            nextTime = clampedStart;
          } else {
            if (fallbackStartPerf === null) {
              fallbackStartPerf = now;
            }
            nextTime = clampedStart + Math.max(0, (now - fallbackStartPerf) / 1000);
          }
        }
        const activeLayout = layoutRef.current;
        const activeTotal = activeLayout.totalDuration;
        const slideCount = activeCollectionRef.current.slides.length;

        if (nextTime >= activeTotal) {
          currentTimeRef.current = activeTotal;
          setCurrentTime(activeTotal);
          setActiveSlideIndex(Math.max(0, slideCount - 1));
          paintFrame(activeTotal, false);
          audioEngineRef.current?.stopPlayback();
          setIsPlaying(false);
          rafRef.current = null;
          if (forExport || isExportingRef.current) {
            void finishExport();
          }
          return;
        }

        currentTimeRef.current = nextTime;
        const seqState = getSequenceFrameState(activeLayout, nextTime);
        paintFrame(nextTime, false);
        const speechEnergy = sampleSpeechEnergy(
          speechProfilesRef.current[seqState.slideIndex],
          seqState.localProgress
        );
        audioEngineRef.current?.setSpeechActivity(speechEnergy);
        audioEngineRef.current?.triggerSlideCues(
          seqState.slideIndex,
          seqState.localProgress,
          slideCount,
          seqState.transitionType
        );

        if (now - lastCommit >= 65) {
          lastCommit = now;
          setCurrentTime(nextTime);
          setActiveSlideIndex(seqState.slideIndex);
          if (forExport || isExportingRef.current) {
            setExportProgress(Math.min(1, nextTime / activeTotal));
          }
        }

        rafRef.current = window.requestAnimationFrame(tick);
      };

      const startSeq = getSequenceFrameState(layoutRef.current, clampedStart);
      setActiveSlideIndex(startSeq.slideIndex);
      paintFrame(clampedStart, false);
      rafRef.current = window.requestAnimationFrame(tick);
    },
    [finishExport, paintFrame, syncVoiceClipsToEngine]
  );

  // Support ?autostart=1 once on initial load for automated verification
  useEffect(() => {
    if (!isAssetsReady || autostartConsumedRef.current) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("autostart") === "1") {
      autostartConsumedRef.current = true;
      playFrom(0, false);
    }
  }, [isAssetsReady, playFrom]);

  const handleTogglePlay = useCallback(() => {
    if (!isAssetsReady || isExportingRef.current) return;
    if (isPlayingRef.current) {
      stopPlayback();
      return;
    }
    const totalDur = layoutRef.current.totalDuration;
    const startFrom =
      !hasStartedOnceRef.current || currentTimeRef.current >= totalDur - 0.15
        ? 0
        : currentTimeRef.current;
    playFrom(startFrom, false);
  }, [isAssetsReady, playFrom, stopPlayback]);

  const handleRestart = useCallback(() => {
    if (!isAssetsReady || isExportingRef.current) return;
    playFrom(0, false);
  }, [isAssetsReady, playFrom]);

  const handleSeek = useCallback(
    (nextTime: number) => {
      const clamped = Math.max(
        0,
        Math.min(nextTime, layoutRef.current.totalDuration)
      );
      hasStartedOnceRef.current = true;
      setHasStartedOnce(true);
      const seqState = getSequenceFrameState(layoutRef.current, clamped);
      setActiveSlideIndex(seqState.slideIndex);

      if (isPlayingRef.current) {
        playFrom(clamped, false);
      } else {
        currentTimeRef.current = clamped;
        setCurrentTime(clamped);
        paintFrame(clamped, false);
      }
    },
    [paintFrame, playFrom]
  );

  const handleDownloadVideo = useCallback(() => {
    const canvas = canvasRef.current;
    if (
      !canvas ||
      slideAssetsRef.current.length === 0 ||
      isExportingRef.current
    ) {
      return;
    }
    setExportError(null);
    stopPlayback();

    try {
      const audioStream = audioEngineRef.current?.getCaptureStream() ?? null;
      recorderRef.current = startCanvasAudioRecording(canvas, audioStream);
      setIsExporting(true);
      setExportProgress(0);
      playFrom(0, true);
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : "Não foi possível gravar o vídeo neste navegador."
      );
      setIsExporting(false);
    }
  }, [playFrom, stopPlayback]);

  const progressPercent =
    duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;
  const isFinished =
    hasStartedOnce && !isPlaying && currentTime >= duration - 0.1;

  return (
    <main
      aria-label="Juntos por uma Escola Melhor, por um Planeta Mais Sustentável"
      data-active-class={activeClassId}
      data-playback-state={
        isExporting ? "exporting" : isPlaying ? "playing" : "paused"
      }
      data-active-slide={activeSlideIndex + 1}
      data-total-slides={activeSlides.length}
      data-audio-loaded={audioLoadedCount}
      className="flex min-h-screen w-full flex-col items-center justify-center bg-[#0E1519] px-4 py-3 text-white"
    >
      <div className="flex w-full max-w-[540px] flex-col items-center">
        {/* Compact header + 5-class tab switcher */}
        <header className="mb-2.5 flex w-full flex-col gap-2">
          <h1
            className="w-full text-center text-[15px] font-bold leading-snug tracking-tight text-white/95 sm:text-lg"
            style={{ fontFamily: "'Bricolage Grotesque', sans-serif" }}
          >
            Juntos por uma Escola Melhor, por um Planeta Mais Sustentável
          </h1>
          <ClassTabs
            collections={CLASS_COLLECTIONS}
            activeClassId={activeClassId}
            disabled={isExporting}
            onSelectClass={handleSelectClass}
          />
        </header>

        {/* Active class video panel */}
        <section
          id="class-video-panel"
          role="tabpanel"
          aria-labelledby={`tab-${activeClassId}`}
          className="flex w-full flex-col items-center"
        >
          {/* Video viewport */}
          <div className="relative flex w-full items-center justify-center">
            {assetError ? (
              <div className="flex aspect-[2382/3368] w-full max-h-[calc(100vh-212px)] flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#162127] p-6 text-center">
                <AlertCircle
                  className="h-9 w-9 text-[#F87171]"
                  aria-hidden="true"
                />
                <p className="mt-3 text-sm font-semibold text-white">
                  {assetError}
                </p>
              </div>
            ) : (
              <div className="relative inline-flex items-center justify-center">
                <canvas
                  ref={canvasRef}
                  width={720}
                  height={1018}
                  data-testid="poster-canvas"
                  onClick={handleTogglePlay}
                  aria-label={`Vídeo animado da ${activeCollection.label} com ${activeSlides.length} cartazes de reciclagem`}
                  className="block aspect-[2382/3368] h-auto max-h-[calc(100vh-212px)] w-auto max-w-full cursor-pointer rounded-2xl shadow-[0_24px_70px_-12px_rgba(0,0,0,0.75)]"
                />

                {/* Initial / replay centered play overlay */}
                {isAssetsReady &&
                  !isPlaying &&
                  !isExporting &&
                  (!hasStartedOnce || isFinished) && (
                    <button
                      type="button"
                      onClick={handleTogglePlay}
                      aria-label={
                        isFinished
                          ? `Ver novamente ${activeCollection.label}`
                          : `Reproduzir vídeo da ${activeCollection.label}`
                      }
                      className="group absolute inset-0 flex items-center justify-center rounded-2xl bg-black/10 transition-colors hover:bg-black/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22D3EE]"
                    >
                      <span className="flex h-18 w-18 items-center justify-center rounded-full bg-[#0F252C]/92 text-white shadow-xl ring-1 ring-white/25 transition-transform duration-150 group-hover:scale-105">
                        {isFinished ? (
                          <RotateCcw className="h-7 w-7" aria-hidden="true" />
                        ) : (
                          <Play
                            className="ml-1 h-8 w-8 fill-white"
                            aria-hidden="true"
                          />
                        )}
                      </span>
                    </button>
                  )}

                {!isAssetsReady && (
                  <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-[#162127]/90">
                    <Loader2
                      className="h-7 w-7 animate-spin text-[#22D3EE]"
                      aria-hidden="true"
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Minimal single-row video player bar */}
          <div className="mt-3 w-full rounded-xl border border-white/10 bg-[#162026] px-3 py-2.5 sm:px-3.5">
            <div className="flex items-center gap-2 sm:gap-2.5">
              <button
                type="button"
                onClick={handleTogglePlay}
                disabled={!isAssetsReady || isExporting}
                aria-label={isPlaying ? "Pausar" : "Reproduzir"}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0891B2] text-white transition-colors hover:bg-[#0E7490] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#22D3EE]"
              >
                {isPlaying ? (
                  <Pause className="h-4 w-4 fill-white" aria-hidden="true" />
                ) : (
                  <Play
                    className="ml-0.5 h-4 w-4 fill-white"
                    aria-hidden="true"
                  />
                )}
              </button>

              <span className="shrink-0 font-mono text-xs text-white/80 tabular-nums">
                {formatTimecode(hasStartedOnce ? currentTime : 0)}
              </span>

              <input
                type="range"
                min={0}
                max={duration}
                step={0.05}
                value={hasStartedOnce ? Math.min(currentTime, duration) : 0}
                disabled={!isAssetsReady || isExporting}
                onChange={(e) => handleSeek(Number(e.target.value))}
                aria-label="Progresso do vídeo"
                className="studio-slider min-w-0 flex-1"
                style={{
                  background: `linear-gradient(to right, #22D3EE 0%, #22D3EE ${
                    hasStartedOnce ? progressPercent : 0
                  }%, rgba(255,255,255,0.2) ${
                    hasStartedOnce ? progressPercent : 0
                  }%, rgba(255,255,255,0.2) 100%)`,
                  height: "6px",
                  borderRadius: "9999px",
                }}
              />

              <span className="shrink-0 font-mono text-xs text-white/55 tabular-nums">
                {formatTimecode(duration)}
              </span>

              <button
                type="button"
                onClick={() => setIsMuted((m) => !m)}
                aria-label={isMuted ? "Ativar som" : "Silenciar som"}
                aria-pressed={isMuted}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-[#22D3EE]"
              >
                {isMuted ? (
                  <VolumeX className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={handleDownloadVideo}
                disabled={!isAssetsReady || isAudioLoading || isExporting}
                aria-label={`Guardar vídeo da ${activeCollection.label}`}
                className="inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/15 bg-white/8 px-2.5 text-xs font-semibold text-white transition-colors hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-45 sm:px-3 focus-visible:outline-2 focus-visible:outline-[#22D3EE]"
              >
                {isExporting ? (
                  <>
                    <Loader2
                      className="h-3.5 w-3.5 animate-spin"
                      aria-hidden="true"
                    />
                    <span className="tabular-nums">
                      {Math.round(exportProgress * 100)}%
                    </span>
                  </>
                ) : (
                  <>
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Guardar vídeo</span>
                    <span className="sm:hidden">Guardar</span>
                  </>
                )}
              </button>
            </div>

            {(isAudioLoading || audioError || exportError) && (
              <div className="mt-2 flex items-center justify-between gap-2 border-t border-white/10 pt-2 text-xs">
                {isAudioLoading && (
                  <span className="inline-flex items-center gap-1.5 text-white/70">
                    <Loader2
                      className="h-3.5 w-3.5 animate-spin text-[#22D3EE]"
                      aria-hidden="true"
                    />
                    A preparar áudio da {activeCollection.label}…
                  </span>
                )}
                {!isAudioLoading && (audioError || exportError) && (
                  <span role="alert" className="text-[#FCA5A5]">
                    {audioError || exportError}
                  </span>
                )}
                {!isAudioLoading && audioError && (
                  <button
                    type="button"
                    onClick={() => setAudioRetryNonce((n) => n + 1)}
                    className="shrink-0 font-semibold text-[#22D3EE] hover:underline"
                  >
                    Tentar novamente
                  </button>
                )}
                {isFinished &&
                  !isAudioLoading &&
                  !audioError &&
                  !exportError && (
                    <button
                      type="button"
                      onClick={handleRestart}
                      className="text-white/75 hover:text-white"
                    >
                      Rever
                    </button>
                  )}
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
