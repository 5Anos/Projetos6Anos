function pickSupportedMimeType(): string {
  const candidates = [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
  ];
  for (const candidate of candidates) {
    if (
      typeof MediaRecorder !== "undefined" &&
      MediaRecorder.isTypeSupported(candidate)
    ) {
      return candidate;
    }
  }
  return "";
}

export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function downloadBase64Wav(base64Wav: string, filename: string) {
  const binary = window.atob(base64Wav);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: "audio/wav" });
  triggerBlobDownload(blob, filename);
}

export type ActiveVideoRecorder = {
  stop: () => Promise<Blob>;
  cancel: () => void;
};

/**
 * Starts real-time canvas + Web Audio recording into a downloadable WebM video file.
 */
export function startCanvasAudioRecording(
  canvas: HTMLCanvasElement,
  audioStream: MediaStream | null
): ActiveVideoRecorder {
  if (typeof MediaRecorder === "undefined") {
    throw new Error(
      "O seu navegador não suporta gravação de vídeo WebM. Pode descarregar a locução em formato WAV."
    );
  }

  const videoStream = canvas.captureStream(30);
  const tracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];
  if (audioStream) {
    tracks.push(...audioStream.getAudioTracks());
  }
  const combinedStream = new MediaStream(tracks);

  const mimeType = pickSupportedMimeType();
  const recorder = new MediaRecorder(
    combinedStream,
    mimeType ? { mimeType, videoBitsPerSecond: 6_000_000 } : undefined
  );

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) {
      chunks.push(event.data);
    }
  };

  let cancelled = false;

  const stop = () =>
    new Promise<Blob>((resolve, reject) => {
      recorder.onstop = () => {
        videoStream.getTracks().forEach((track) => track.stop());
        if (cancelled) {
          reject(new Error("Gravação cancelada."));
          return;
        }
        resolve(new Blob(chunks, { type: mimeType || "video/webm" }));
      };
      recorder.onerror = () => {
        videoStream.getTracks().forEach((track) => track.stop());
        reject(new Error("Ocorreu um erro durante a gravação do vídeo."));
      };

      if (recorder.state !== "inactive") {
        recorder.stop();
      } else {
        resolve(new Blob(chunks, { type: mimeType || "video/webm" }));
      }
    });

  const cancel = () => {
    cancelled = true;
    if (recorder.state !== "inactive") {
      recorder.stop();
    }
    videoStream.getTracks().forEach((track) => track.stop());
  };

  recorder.start(200);
  return { stop, cancel };
}
