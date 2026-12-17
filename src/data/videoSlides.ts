export type ZoneMotionType =
  | "drop"
  | "slideUp"
  | "slideLeft"
  | "slideRight"
  | "pop"
  | "zoomSpin";

export type ZoneLiveMotion =
  | "none"
  | "hop"
  | "sway"
  | "pulse"
  | "wiggle"
  | "bounce";

export type SlideZone = {
  /** Normalized source & destination rect (0..1 of the poster's fitted area) */
  x: number;
  y: number;
  w: number;
  h: number;
  enterStart: number;
  enterEnd: number;
  motion: ZoneMotionType;
  /** Continuous living motion after the element arrives */
  liveMotion?: ZoneLiveMotion;
};

export type SlideSparkle = {
  x: number;
  y: number;
  color: string;
  start: number;
  end: number;
  size: number;
};

export type CameraKeyframe = {
  /** Normalized slide progress 0..1 */
  at: number;
  scale: number;
  /** Horizontal pan offset as fraction of canvas width */
  offsetX: number;
  /** Vertical pan offset as fraction of canvas height */
  offsetY: number;
  /** Subtle dynamic tilt in radians */
  rotation: number;
};

export type VideoSlideConfig = {
  id: string;
  title: string;
  imageUrl: string;
  ptNarration: string;
  /** Seamless matte color matching the poster's edges */
  bgColor: string;
  /** Accent palette used for drifting eco-leaves & sparkles */
  accentColors: [string, string, string];
  /**
   * - "poster1-sprites": dedicated 7-sprite layer extraction
   * - "zoned": reveals distinct visual zones of the poster sequentially + continuous part motion
   * - "kinetic": 3-stage dynamic story camera (focus zoom -> pan -> full poster reveal at 1.0x)
   */
  animationMode: "poster1-sprites" | "zoned" | "kinetic";
  zones?: SlideZone[];
  cameraKeyframes?: CameraKeyframe[];
  sparkles: SlideSparkle[];
};

export type ClassId = "6A" | "6B" | "6D" | "6E" | "6F";

export type ClassVideoCollection = {
  id: ClassId;
  label: string;
  shortLabel: string;
  exportFileName: string;
  prebuiltAudioUrl: string;
  slides: VideoSlideConfig[];
};

export const PT_PT_VOICE_STYLE =
  "Português de Portugal (pt-PT), sotaque europeu de Lisboa autêntico e natural, tom jovem, entusiasta, claro e acolhedor para alunos do 6.º ano";

const SLIDES_6A: VideoSlideConfig[] = [
  {
    id: "6a-01-atencao",
    title: "Atenção — Pára de Poluir!",
    imageUrl: "/assets/aistudio/aten__o_fef4deef.jpg",
    ptNarration:
      "Atenção! Pára de poluir! Usa sempre os ecopontos para reciclar. O planeta agradece!",
    bgColor: "#FBF8F3",
    accentColors: ["#16A34A", "#2563EB", "#F59E0B"],
    animationMode: "poster1-sprites",
    sparkles: [
      { x: 0.2, y: 0.22, color: "#16A34A", start: 0.16, end: 0.48, size: 0.025 },
      { x: 0.82, y: 0.48, color: "#2563EB", start: 0.42, end: 0.76, size: 0.025 },
      { x: 0.5, y: 0.86, color: "#F59E0B", start: 0.62, end: 0.92, size: 0.026 },
    ],
  },
  {
    id: "6a-02-bernardo-guilherme",
    title: "Reciclar é Transformar o Futuro",
    imageUrl:
      "/assets/aistudio/Cartaz_Bernardo_e_Guilherme_RECICLAGEM_871da4f1.jpg",
    ptNarration:
      "Reciclar é transformar o futuro! A escola é a casa de todos, por isso mantém-na limpa.",
    bgColor: "#FFFDF7",
    accentColors: ["#2E7D32", "#FACC15", "#EF4444"],
    animationMode: "zoned",
    zones: [
      {
        x: 0,
        y: 0,
        w: 1,
        h: 0.215,
        enterStart: 0.02,
        enterEnd: 0.16,
        motion: "drop",
        liveMotion: "pulse",
      },
      {
        x: 0,
        y: 0.215,
        w: 1,
        h: 0.105,
        enterStart: 0.12,
        enterEnd: 0.26,
        motion: "slideRight",
        liveMotion: "none",
      },
      {
        x: 0,
        y: 0.32,
        w: 1,
        h: 0.12,
        enterStart: 0.22,
        enterEnd: 0.36,
        motion: "pop",
        liveMotion: "pulse",
      },
      {
        x: 0,
        y: 0.44,
        w: 1,
        h: 0.225,
        enterStart: 0.32,
        enterEnd: 0.48,
        motion: "slideUp",
        liveMotion: "none",
      },
      {
        x: 0,
        y: 0.665,
        w: 0.345,
        h: 0.335,
        enterStart: 0.44,
        enterEnd: 0.6,
        motion: "slideLeft",
        liveMotion: "hop",
      },
      {
        x: 0.345,
        y: 0.665,
        w: 0.31,
        h: 0.335,
        enterStart: 0.52,
        enterEnd: 0.68,
        motion: "slideUp",
        liveMotion: "wiggle",
      },
      {
        x: 0.655,
        y: 0.665,
        w: 0.345,
        h: 0.335,
        enterStart: 0.6,
        enterEnd: 0.76,
        motion: "slideRight",
        liveMotion: "hop",
      },
    ],
    sparkles: [
      { x: 0.84, y: 0.16, color: "#84CC16", start: 0.16, end: 0.46, size: 0.025 },
      { x: 0.18, y: 0.7, color: "#16A34A", start: 0.48, end: 0.8, size: 0.024 },
      { x: 0.82, y: 0.7, color: "#EF4444", start: 0.62, end: 0.92, size: 0.024 },
    ],
  },
  {
    id: "6a-03-anita-matias",
    title: "Diz Não ao Plástico",
    imageUrl: "/assets/aistudio/CARTAZ_ESCOLA_ANITA_MATIAS_6aaf6a4d.jpg",
    ptNarration:
      "Diz não ao plástico e sim a um futuro sustentável! Usa garrafas recicláveis e leva sacos de pano às compras.",
    bgColor: "#F2FC74",
    accentColors: ["#15803D", "#EA580C", "#2563EB"],
    animationMode: "zoned",
    zones: [
      {
        x: 0,
        y: 0,
        w: 1,
        h: 0.255,
        enterStart: 0.02,
        enterEnd: 0.18,
        motion: "drop",
        liveMotion: "wiggle",
      },
      {
        x: 0,
        y: 0.255,
        w: 0.38,
        h: 0.745,
        enterStart: 0.12,
        enterEnd: 0.32,
        motion: "slideLeft",
        liveMotion: "sway",
      },
      {
        x: 0.38,
        y: 0.255,
        w: 0.62,
        h: 0.17,
        enterStart: 0.22,
        enterEnd: 0.38,
        motion: "pop",
        liveMotion: "pulse",
      },
      {
        x: 0.38,
        y: 0.425,
        w: 0.62,
        h: 0.23,
        enterStart: 0.34,
        enterEnd: 0.54,
        motion: "slideRight",
        liveMotion: "none",
      },
      {
        x: 0.38,
        y: 0.655,
        w: 0.62,
        h: 0.345,
        enterStart: 0.5,
        enterEnd: 0.68,
        motion: "slideUp",
        liveMotion: "none",
      },
    ],
    sparkles: [
      { x: 0.54, y: 0.15, color: "#EF4444", start: 0.14, end: 0.44, size: 0.025 },
      { x: 0.84, y: 0.34, color: "#15803D", start: 0.3, end: 0.64, size: 0.024 },
      { x: 0.24, y: 0.64, color: "#2563EB", start: 0.54, end: 0.88, size: 0.024 },
    ],
  },
  {
    id: "6a-04-meio-ambiente",
    title: "Ajude o Meio Ambiente",
    imageUrl:
      "/assets/aistudio/Cartaz_meio_ambiente_lixo_no_lixo_moderno_branco_verde_a3831cd7.jpg",
    ptNarration:
      "Ajude o meio ambiente! Coloca sempre o lixo no lixo para mantermos o nosso espaço limpo e saudável.",
    bgColor: "#FFFFFF",
    accentColors: ["#16A34A", "#22C55E", "#15803D"],
    animationMode: "zoned",
    zones: [
      {
        x: 0,
        y: 0,
        w: 1,
        h: 0.305,
        enterStart: 0.02,
        enterEnd: 0.2,
        motion: "drop",
        liveMotion: "pulse",
      },
      {
        x: 0,
        y: 0.305,
        w: 1,
        h: 0.42,
        enterStart: 0.2,
        enterEnd: 0.42,
        motion: "pop",
        liveMotion: "bounce",
      },
      {
        x: 0,
        y: 0.725,
        w: 1,
        h: 0.275,
        enterStart: 0.42,
        enterEnd: 0.62,
        motion: "slideUp",
        liveMotion: "pulse",
      },
    ],
    sparkles: [
      { x: 0.84, y: 0.18, color: "#FFFFFF", start: 0.16, end: 0.46, size: 0.025 },
      { x: 0.36, y: 0.56, color: "#22C55E", start: 0.38, end: 0.72, size: 0.026 },
      { x: 0.82, y: 0.84, color: "#15803D", start: 0.58, end: 0.9, size: 0.024 },
    ],
  },
  {
    id: "6a-05-reciclagem-papel",
    title: "Escola a Brilhar — Papel e Cartão",
    imageUrl: "/assets/aistudio/Cartaz_reciclagem_do_papel_d94bf335.jpg",
    ptNarration:
      "Escola a brilhar! O azul é para papel e cartão. Coloca-os sempre na reciclagem certa e ajuda a nossa escola.",
    bgColor: "#466DFB",
    accentColors: ["#FFFFFF", "#FDE047", "#38BDF8"],
    animationMode: "kinetic",
    cameraKeyframes: [
      { at: 0.0, scale: 1.04, offsetX: 0, offsetY: 0.04, rotation: 0 },
      { at: 0.18, scale: 1.28, offsetX: 0, offsetY: 0.14, rotation: -0.016 },
      { at: 0.44, scale: 1.26, offsetX: 0, offsetY: -0.02, rotation: 0.014 },
      { at: 0.64, scale: 1.22, offsetX: 0, offsetY: -0.14, rotation: -0.012 },
      { at: 0.8, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
      { at: 1.0, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
    ],
    sparkles: [
      { x: 0.86, y: 0.14, color: "#FDE047", start: 0.14, end: 0.46, size: 0.026 },
      { x: 0.16, y: 0.52, color: "#FFFFFF", start: 0.38, end: 0.72, size: 0.024 },
      { x: 0.82, y: 0.84, color: "#93C5FD", start: 0.58, end: 0.9, size: 0.024 },
    ],
  },
  {
    id: "6a-06-vamos-reciclar",
    title: "Vamos Reciclar — 3 Regras de Ouro",
    imageUrl:
      "/assets/aistudio/Green_Illustrative_Save_the_Earth_With_3R_Poster_daf20017.jpg",
    ptNarration:
      "Vamos reciclar! Não deites lixo no chão, cuida do ambiente no planeta e transforma o lixo em recurso.",
    bgColor: "#0030A8",
    accentColors: ["#22D3EE", "#FACC15", "#38BDF8"],
    animationMode: "kinetic",
    cameraKeyframes: [
      { at: 0.0, scale: 1.04, offsetX: 0, offsetY: 0.04, rotation: 0 },
      { at: 0.18, scale: 1.26, offsetX: 0, offsetY: 0.14, rotation: -0.016 },
      { at: 0.44, scale: 1.24, offsetX: 0.03, offsetY: -0.04, rotation: 0.014 },
      { at: 0.64, scale: 1.24, offsetX: -0.03, offsetY: -0.14, rotation: -0.014 },
      { at: 0.8, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
      { at: 1.0, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
    ],
    sparkles: [
      { x: 0.16, y: 0.42, color: "#FACC15", start: 0.18, end: 0.48, size: 0.024 },
      { x: 0.86, y: 0.58, color: "#FACC15", start: 0.38, end: 0.7, size: 0.024 },
      { x: 0.16, y: 0.74, color: "#22D3EE", start: 0.56, end: 0.88, size: 0.024 },
    ],
  },
  {
    id: "6a-07-vidrao",
    title: "Vidrão — Cada Resíduo no Seu Lugar",
    imageUrl:
      "/assets/aistudio/Lixeiras_coleta_seletiva_significado_cartaz_poster_dcd6c264.jpg",
    ptNarration:
      "No vidrão colocamos o vidro. Conhece bem as cores de cada contentor para separares tudo sem enganares.",
    bgColor: "#FFFFFF",
    accentColors: ["#16A34A", "#2563EB", "#FACC15"],
    animationMode: "zoned",
    zones: [
      {
        x: 0,
        y: 0,
        w: 1,
        h: 0.18,
        enterStart: 0.02,
        enterEnd: 0.18,
        motion: "drop",
        liveMotion: "pulse",
      },
      {
        x: 0,
        y: 0.18,
        w: 1,
        h: 0.43,
        enterStart: 0.16,
        enterEnd: 0.38,
        motion: "pop",
        liveMotion: "hop",
      },
      {
        x: 0,
        y: 0.61,
        w: 1,
        h: 0.39,
        enterStart: 0.38,
        enterEnd: 0.6,
        motion: "slideUp",
        liveMotion: "none",
      },
    ],
    sparkles: [
      { x: 0.24, y: 0.28, color: "#16A34A", start: 0.2, end: 0.54, size: 0.025 },
      { x: 0.76, y: 0.34, color: "#22C55E", start: 0.38, end: 0.74, size: 0.025 },
      { x: 0.5, y: 0.84, color: "#FACC15", start: 0.56, end: 0.9, size: 0.023 },
    ],
  },
  {
    id: "6a-08-ecoponto-azul",
    title: "Recicla o Papel no Ecoponto Azul",
    imageUrl:
      "/assets/aistudio/Recicla_o_Papel_e_o_Cart_o_no_ecoponto_azul_7aa0a8bc.jpg",
    ptNarration:
      "Recicla o papel! Ajuda a nossa escola colocando papel, cartão e caixas de cereais no ecoponto azul.",
    bgColor: "#2167C5",
    accentColors: ["#38BDF8", "#FFFFFF", "#93C5FD"],
    animationMode: "kinetic",
    cameraKeyframes: [
      { at: 0.0, scale: 1.04, offsetX: 0, offsetY: 0.04, rotation: 0 },
      { at: 0.18, scale: 1.28, offsetX: 0, offsetY: 0.14, rotation: -0.016 },
      { at: 0.44, scale: 1.26, offsetX: 0, offsetY: 0.0, rotation: 0.014 },
      { at: 0.64, scale: 1.24, offsetX: 0, offsetY: -0.14, rotation: -0.012 },
      { at: 0.8, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
      { at: 1.0, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
    ],
    sparkles: [
      { x: 0.84, y: 0.16, color: "#FFFFFF", start: 0.14, end: 0.46, size: 0.025 },
      { x: 0.52, y: 0.46, color: "#38BDF8", start: 0.36, end: 0.72, size: 0.026 },
      { x: 0.78, y: 0.82, color: "#93C5FD", start: 0.58, end: 0.9, size: 0.024 },
    ],
  },
  {
    id: "6a-09-missao-reciclagem",
    title: "Missão Reciclagem!!",
    imageUrl: "/assets/aistudio/MISS_O_RECICLAGEM___a2b680b8.jpg",
    ptNarration:
      "Missão reciclagem! Papel no azul, vidro no verde e plástico no amarelo: juntos tornamos o mundo mais limpo.",
    bgColor: "#F6F9FC",
    accentColors: ["#2563EB", "#16A34A", "#FACC15"],
    animationMode: "zoned",
    zones: [
      {
        x: 0,
        y: 0,
        w: 1,
        h: 0.38,
        enterStart: 0.02,
        enterEnd: 0.18,
        motion: "drop",
        liveMotion: "pulse",
      },
      {
        x: 0,
        y: 0.38,
        w: 1,
        h: 0.17,
        enterStart: 0.18,
        enterEnd: 0.36,
        motion: "pop",
        liveMotion: "hop",
      },
      {
        x: 0,
        y: 0.55,
        w: 0.5,
        h: 0.2,
        enterStart: 0.32,
        enterEnd: 0.5,
        motion: "slideLeft",
        liveMotion: "hop",
      },
      {
        x: 0.5,
        y: 0.55,
        w: 0.5,
        h: 0.2,
        enterStart: 0.42,
        enterEnd: 0.6,
        motion: "slideRight",
        liveMotion: "hop",
      },
      {
        x: 0,
        y: 0.75,
        w: 1,
        h: 0.25,
        enterStart: 0.54,
        enterEnd: 0.72,
        motion: "slideUp",
        liveMotion: "none",
      },
    ],
    sparkles: [
      { x: 0.5, y: 0.42, color: "#2563EB", start: 0.22, end: 0.54, size: 0.025 },
      { x: 0.26, y: 0.62, color: "#16A34A", start: 0.38, end: 0.72, size: 0.024 },
      { x: 0.74, y: 0.62, color: "#F59E0B", start: 0.5, end: 0.86, size: 0.024 },
    ],
  },
  {
    id: "6a-10-angelina-madalena",
    title: "Escola Limpa — Deixe a Escola Limpa e Recicle",
    imageUrl: "/assets/aistudio/Cartaz_da_Angelina_e_Madalena_b507a5f1.jpg",
    ptNarration:
      "Escola limpa! Deixa a escola limpa e recicla: nas nossas mãos está o cuidado com o coração do planeta.",
    bgColor: "#F6F4EF",
    accentColors: ["#16A34A", "#2563EB", "#F59E0B"],
    animationMode: "kinetic",
    cameraKeyframes: [
      { at: 0.0, scale: 1.04, offsetX: 0, offsetY: 0.04, rotation: 0 },
      { at: 0.18, scale: 1.28, offsetX: 0, offsetY: 0.14, rotation: -0.016 },
      { at: 0.44, scale: 1.26, offsetX: 0, offsetY: -0.02, rotation: 0.014 },
      { at: 0.64, scale: 1.24, offsetX: 0, offsetY: -0.14, rotation: -0.012 },
      { at: 0.8, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
      { at: 1.0, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
    ],
    sparkles: [
      { x: 0.5, y: 0.34, color: "#F59E0B", start: 0.16, end: 0.48, size: 0.026 },
      { x: 0.24, y: 0.74, color: "#16A34A", start: 0.4, end: 0.74, size: 0.024 },
      { x: 0.76, y: 0.74, color: "#2563EB", start: 0.58, end: 0.9, size: 0.024 },
    ],
  },
  {
    id: "6a-11-sem-poluicao",
    title: "Vamos Parar de Poluir",
    imageUrl: "/assets/aistudio/SEM_PULUI__O_91b83ca8.jpg",
    ptNarration:
      "Vamos parar de poluir e de deitar lixo no chão! Escolhe sempre a reciclagem. Parabéns à turma do 6.º A!",
    bgColor: "#9D3B57",
    accentColors: ["#FACC15", "#22C55E", "#38BDF8"],
    animationMode: "kinetic",
    cameraKeyframes: [
      { at: 0.0, scale: 1.04, offsetX: 0, offsetY: 0.04, rotation: 0 },
      { at: 0.18, scale: 1.28, offsetX: 0.03, offsetY: 0.14, rotation: -0.016 },
      { at: 0.44, scale: 1.26, offsetX: 0, offsetY: -0.02, rotation: 0.014 },
      { at: 0.64, scale: 1.22, offsetX: -0.02, offsetY: -0.14, rotation: -0.012 },
      { at: 0.78, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
      { at: 1.0, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
    ],
    sparkles: [
      { x: 0.34, y: 0.14, color: "#FDE047", start: 0.14, end: 0.46, size: 0.025 },
      { x: 0.5, y: 0.48, color: "#22C55E", start: 0.38, end: 0.74, size: 0.026 },
      { x: 0.76, y: 0.78, color: "#38BDF8", start: 0.58, end: 0.92, size: 0.025 },
    ],
  },
];

// Preserves exact cached PT-PT narrations for Turma 6.º B so disk cache hits instantly
const SLIDES_6B: VideoSlideConfig[] = [
  {
    id: "6b-01-segunda-casa",
    title: "A Escola é a Nossa Segunda Casa",
    imageUrl: "/assets/aistudio/Cartaz_ESCOLA_4d1ed1d2.png",
    ptNarration:
      "A escola é a nossa segunda casa. Mantém-na limpa! Vês esta árvore? Ajuda-nos a combater a poluição!",
    bgColor: "#FFFFFF",
    accentColors: ["#16A34A", "#EF4444", "#22C55E"],
    animationMode: "zoned",
    zones: [
      {
        x: 0,
        y: 0,
        w: 1,
        h: 0.36,
        enterStart: 0.02,
        enterEnd: 0.18,
        motion: "drop",
        liveMotion: "pulse",
      },
      {
        x: 0,
        y: 0.36,
        w: 1,
        h: 0.42,
        enterStart: 0.18,
        enterEnd: 0.44,
        motion: "pop",
        liveMotion: "sway",
      },
      {
        x: 0,
        y: 0.78,
        w: 1,
        h: 0.22,
        enterStart: 0.44,
        enterEnd: 0.64,
        motion: "slideUp",
        liveMotion: "pulse",
      },
    ],
    sparkles: [
      { x: 0.44, y: 0.44, color: "#22C55E", start: 0.18, end: 0.52, size: 0.026 },
      { x: 0.76, y: 0.6, color: "#16A34A", start: 0.38, end: 0.74, size: 0.024 },
      { x: 0.84, y: 0.84, color: "#EF4444", start: 0.58, end: 0.9, size: 0.023 },
    ],
  },
  {
    id: "6b-02-escola-limpa",
    title: "Escola Limpa — A Escola é Tua!",
    imageUrl: "/assets/aistudio/cartaz_87644126.png",
    ptNarration:
      "Escola limpa! A escola é tua, por isso não deites lixo para o chão. Vamos cuidar dela todos juntos!",
    bgColor: "#F6FEFB",
    accentColors: ["#15803D", "#EA580C", "#38BDF8"],
    animationMode: "zoned",
    zones: [
      {
        x: 0,
        y: 0,
        w: 1,
        h: 0.27,
        enterStart: 0.02,
        enterEnd: 0.18,
        motion: "drop",
        liveMotion: "pulse",
      },
      {
        x: 0,
        y: 0.27,
        w: 1,
        h: 0.16,
        enterStart: 0.16,
        enterEnd: 0.34,
        motion: "pop",
        liveMotion: "pulse",
      },
      {
        x: 0,
        y: 0.43,
        w: 1,
        h: 0.57,
        enterStart: 0.32,
        enterEnd: 0.56,
        motion: "slideUp",
        liveMotion: "sway",
      },
    ],
    sparkles: [
      { x: 0.84, y: 0.12, color: "#15803D", start: 0.14, end: 0.46, size: 0.024 },
      { x: 0.5, y: 0.33, color: "#EA580C", start: 0.32, end: 0.66, size: 0.025 },
      { x: 0.72, y: 0.64, color: "#38BDF8", start: 0.54, end: 0.88, size: 0.024 },
    ],
  },
  {
    id: "6b-03-deixa-a-tua-marca",
    title: "Atenção — Deixa a Tua Marca, Não o Teu Lixo",
    imageUrl: "/assets/aistudio/meio_ambiente_f9c88a58.png",
    ptNarration:
      "Atenção! Deixa a tua marca, não o teu lixo. Não sujes o teu espaço: utiliza sempre os caixotes e mostra respeito pela escola.",
    bgColor: "#FFFFFF",
    accentColors: ["#EF4444", "#0EA5E9", "#16A34A"],
    animationMode: "zoned",
    zones: [
      {
        x: 0,
        y: 0,
        w: 1,
        h: 0.345,
        enterStart: 0.02,
        enterEnd: 0.18,
        motion: "drop",
        liveMotion: "pulse",
      },
      {
        x: 0,
        y: 0.345,
        w: 0.62,
        h: 0.655,
        enterStart: 0.18,
        enterEnd: 0.42,
        motion: "slideLeft",
        liveMotion: "none",
      },
      {
        x: 0.62,
        y: 0.345,
        w: 0.38,
        h: 0.655,
        enterStart: 0.36,
        enterEnd: 0.58,
        motion: "slideRight",
        liveMotion: "bounce",
      },
    ],
    sparkles: [
      { x: 0.16, y: 0.42, color: "#EF4444", start: 0.18, end: 0.5, size: 0.024 },
      { x: 0.72, y: 0.62, color: "#16A34A", start: 0.4, end: 0.74, size: 0.025 },
      { x: 0.82, y: 0.44, color: "#0EA5E9", start: 0.58, end: 0.9, size: 0.023 },
    ],
  },
  {
    id: "6b-04-caixote-nao-morde",
    title: "O Caixote do Lixo Não Morde",
    imageUrl:
      "/assets/aistudio/ENZO_RODRIGUES_PATRICIA_LINHARES__2__55669f52.png",
    ptNarration:
      "O caixote do lixo não morde! Experimenta usá-lo e coloca todas as embalagens de plástico no lugar certo.",
    bgColor: "#FF5C3E",
    accentColors: ["#FDE047", "#FFFFFF", "#38BDF8"],
    animationMode: "kinetic",
    cameraKeyframes: [
      { at: 0.0, scale: 1.04, offsetX: 0, offsetY: 0.04, rotation: 0 },
      { at: 0.18, scale: 1.28, offsetX: 0, offsetY: 0.14, rotation: -0.016 },
      { at: 0.44, scale: 1.26, offsetX: 0, offsetY: -0.04, rotation: 0.015 },
      { at: 0.64, scale: 1.24, offsetX: 0, offsetY: -0.14, rotation: -0.012 },
      { at: 0.8, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
      { at: 1.0, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
    ],
    sparkles: [
      { x: 0.84, y: 0.22, color: "#FDE047", start: 0.14, end: 0.46, size: 0.025 },
      { x: 0.5, y: 0.62, color: "#FFFFFF", start: 0.38, end: 0.74, size: 0.026 },
      { x: 0.74, y: 0.84, color: "#38BDF8", start: 0.58, end: 0.9, size: 0.024 },
    ],
  },
  {
    id: "6b-05-67-dias",
    title: "67 Dias Para Limpar a Escola",
    imageUrl: "/assets/aistudio/pietro_e_vicente_f94a46e1.png",
    ptNarration:
      "Ajuda-nos a deixar a escola limpa! Sessenta e sete dias para limpar a escola, com cada resíduo no seu contentor.",
    bgColor: "#F6FDE9",
    accentColors: ["#16A34A", "#22C55E", "#84CC16"],
    animationMode: "zoned",
    zones: [
      {
        x: 0,
        y: 0,
        w: 1,
        h: 0.355,
        enterStart: 0.02,
        enterEnd: 0.18,
        motion: "drop",
        liveMotion: "pulse",
      },
      {
        x: 0,
        y: 0.355,
        w: 0.5,
        h: 0.215,
        enterStart: 0.18,
        enterEnd: 0.36,
        motion: "slideLeft",
        liveMotion: "wiggle",
      },
      {
        x: 0.5,
        y: 0.355,
        w: 0.5,
        h: 0.215,
        enterStart: 0.26,
        enterEnd: 0.44,
        motion: "slideRight",
        liveMotion: "hop",
      },
      {
        x: 0,
        y: 0.57,
        w: 1,
        h: 0.43,
        enterStart: 0.42,
        enterEnd: 0.64,
        motion: "pop",
        liveMotion: "pulse",
      },
    ],
    sparkles: [
      { x: 0.22, y: 0.44, color: "#16A34A", start: 0.2, end: 0.52, size: 0.024 },
      { x: 0.78, y: 0.44, color: "#22C55E", start: 0.34, end: 0.68, size: 0.024 },
      { x: 0.5, y: 0.66, color: "#84CC16", start: 0.52, end: 0.88, size: 0.026 },
    ],
  },
  {
    id: "6b-06-cuida-da-escola",
    title: "Cuida da Tua Escola!!!",
    imageUrl: "/assets/aistudio/Texto_do_seu_par_grafo__2__23adf846.png",
    ptNarration:
      "Cuida da tua escola! Separa sempre o papel no azul, o vidro no verde e o plástico no amarelo.",
    bgColor: "#FFFFFF",
    accentColors: ["#2563EB", "#16A34A", "#FACC15"],
    animationMode: "zoned",
    zones: [
      {
        x: 0,
        y: 0,
        w: 1,
        h: 0.2,
        enterStart: 0.02,
        enterEnd: 0.16,
        motion: "drop",
        liveMotion: "pulse",
      },
      {
        x: 0,
        y: 0.2,
        w: 1,
        h: 0.475,
        enterStart: 0.16,
        enterEnd: 0.36,
        motion: "zoomSpin",
        liveMotion: "pulse",
      },
      {
        x: 0,
        y: 0.675,
        w: 0.38,
        h: 0.325,
        enterStart: 0.36,
        enterEnd: 0.52,
        motion: "slideLeft",
        liveMotion: "hop",
      },
      {
        x: 0.38,
        y: 0.675,
        w: 0.31,
        h: 0.325,
        enterStart: 0.44,
        enterEnd: 0.6,
        motion: "slideUp",
        liveMotion: "wiggle",
      },
      {
        x: 0.69,
        y: 0.675,
        w: 0.31,
        h: 0.325,
        enterStart: 0.52,
        enterEnd: 0.68,
        motion: "slideRight",
        liveMotion: "hop",
      },
    ],
    sparkles: [
      { x: 0.22, y: 0.72, color: "#2563EB", start: 0.38, end: 0.68, size: 0.024 },
      { x: 0.54, y: 0.7, color: "#16A34A", start: 0.48, end: 0.78, size: 0.025 },
      { x: 0.85, y: 0.72, color: "#FACC15", start: 0.58, end: 0.9, size: 0.024 },
    ],
  },
  {
    id: "6b-07-plastico-nao-no-chao",
    title: "É Aqui Que Se Põe o Plástico, Não no Chão!",
    imageUrl: "/assets/aistudio/escola_509cecae.png",
    ptNarration:
      "É aqui que se põe o plástico, não no chão! Se não reciclarmos, o planeta enche-se de lixo. Usa o ecoponto amarelo!",
    bgColor: "#7DE057",
    accentColors: ["#FACC15", "#0284C7", "#EF4444"],
    animationMode: "zoned",
    zones: [
      {
        x: 0,
        y: 0,
        w: 1,
        h: 0.34,
        enterStart: 0.02,
        enterEnd: 0.18,
        motion: "drop",
        liveMotion: "pulse",
      },
      {
        x: 0,
        y: 0.34,
        w: 0.54,
        h: 0.66,
        enterStart: 0.18,
        enterEnd: 0.4,
        motion: "slideLeft",
        liveMotion: "sway",
      },
      {
        x: 0.54,
        y: 0.34,
        w: 0.46,
        h: 0.66,
        enterStart: 0.36,
        enterEnd: 0.58,
        motion: "slideRight",
        liveMotion: "hop",
      },
    ],
    sparkles: [
      { x: 0.72, y: 0.44, color: "#EF4444", start: 0.24, end: 0.56, size: 0.025 },
      { x: 0.74, y: 0.74, color: "#FDE047", start: 0.44, end: 0.78, size: 0.026 },
      { x: 0.28, y: 0.76, color: "#0284C7", start: 0.58, end: 0.9, size: 0.024 },
    ],
  },
  {
    id: "6b-08-mudanca-comeca-em-nos",
    title: "A Mudança Começa em Nós!",
    imageUrl: "/assets/aistudio/CARTAZ_ESCOLA_AMBIENTE_763e2421.png",
    ptNarration:
      "A mudança começa em nós! Reciclar não custa nada: faz a escolha certa e protege o ambiente.",
    bgColor: "#46C64B",
    accentColors: ["#FDE047", "#FFFFFF", "#15803D"],
    animationMode: "kinetic",
    cameraKeyframes: [
      { at: 0.0, scale: 1.04, offsetX: 0, offsetY: 0.04, rotation: 0 },
      { at: 0.18, scale: 1.28, offsetX: 0, offsetY: 0.14, rotation: -0.016 },
      { at: 0.44, scale: 1.26, offsetX: 0, offsetY: 0.02, rotation: 0.015 },
      { at: 0.64, scale: 1.24, offsetX: 0, offsetY: -0.14, rotation: -0.012 },
      { at: 0.8, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
      { at: 1.0, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
    ],
    sparkles: [
      { x: 0.5, y: 0.4, color: "#FDE047", start: 0.16, end: 0.5, size: 0.027 },
      { x: 0.46, y: 0.72, color: "#FFFFFF", start: 0.4, end: 0.74, size: 0.024 },
      { x: 0.82, y: 0.84, color: "#FDE047", start: 0.58, end: 0.9, size: 0.024 },
    ],
  },
  {
    id: "6b-09-futuro-amanha",
    title: "O Futuro Que Vais Viver Amanhã",
    imageUrl: "/assets/aistudio/cartaz_beatriz_e_sophia_6_B_65f7446b.png",
    ptNarration:
      "O plástico que deitas fora hoje pode ser o futuro que vais viver amanhã. Obrigada a todos pela proteção do nosso planeta!",
    bgColor: "#DCDCC8",
    accentColors: ["#16A34A", "#22C55E", "#F59E0B"],
    animationMode: "kinetic",
    cameraKeyframes: [
      { at: 0.0, scale: 1.04, offsetX: 0, offsetY: 0.04, rotation: 0 },
      { at: 0.18, scale: 1.28, offsetX: -0.04, offsetY: 0.14, rotation: -0.016 },
      { at: 0.44, scale: 1.26, offsetX: 0.03, offsetY: 0.04, rotation: 0.014 },
      { at: 0.64, scale: 1.24, offsetX: -0.02, offsetY: -0.14, rotation: -0.012 },
      { at: 0.78, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
      { at: 1.0, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
    ],
    sparkles: [
      { x: 0.24, y: 0.18, color: "#15803D", start: 0.14, end: 0.46, size: 0.025 },
      { x: 0.72, y: 0.64, color: "#22C55E", start: 0.38, end: 0.74, size: 0.026 },
      { x: 0.5, y: 0.82, color: "#F59E0B", start: 0.58, end: 0.92, size: 0.025 },
    ],
  },
];

// Preserves exact cached PT-PT narrations for Turma 6.º D so disk cache hits instantly
const SLIDES_6D: VideoSlideConfig[] = [
  {
    id: "6d-01-projeto-reciclar",
    title: "Projeto Reciclar — Ecoponto Azul",
    imageUrl: "/assets/aistudio/ecoponto_6d_gabriel_e_carmo_f8317381_p1.png",
    ptNarration:
      "Projeto Reciclar! No ecoponto azul coloca embalagens de cartão, caixas de cereais e caixas de pizza limpas.",
    bgColor: "#05256A",
    accentColors: ["#38BDF8", "#FDE047", "#93C5FD"],
    animationMode: "zoned",
    zones: [
      {
        x: 0,
        y: 0,
        w: 1,
        h: 0.165,
        enterStart: 0.02,
        enterEnd: 0.18,
        motion: "drop",
        liveMotion: "pulse",
      },
      {
        x: 0,
        y: 0.165,
        w: 1,
        h: 0.255,
        enterStart: 0.14,
        enterEnd: 0.34,
        motion: "slideLeft",
        liveMotion: "sway",
      },
      {
        x: 0,
        y: 0.42,
        w: 1,
        h: 0.308,
        enterStart: 0.28,
        enterEnd: 0.48,
        motion: "slideRight",
        liveMotion: "none",
      },
      {
        x: 0,
        y: 0.728,
        w: 1,
        h: 0.272,
        enterStart: 0.44,
        enterEnd: 0.64,
        motion: "slideUp",
        liveMotion: "bounce",
      },
    ],
    sparkles: [
      { x: 0.85, y: 0.14, color: "#93C5FD", start: 0.16, end: 0.46, size: 0.025 },
      { x: 0.2, y: 0.78, color: "#38BDF8", start: 0.46, end: 0.82, size: 0.026 },
      { x: 0.8, y: 0.66, color: "#FDE047", start: 0.58, end: 0.9, size: 0.022 },
    ],
  },
  {
    id: "6d-02-reciclagem-tres-ecopontos",
    title: "Reciclagem — Ajuda a Manter a Escola Limpa!!",
    imageUrl: "/assets/aistudio/pl_stico_349d76a6_p1.png",
    ptNarration:
      "Reciclagem: ajuda a manter a escola limpa! Separa o vidro no verde, o papel no azul e o plástico no amarelo.",
    bgColor: "#D9D9D9",
    accentColors: ["#16A34A", "#2563EB", "#F59E0B"],
    animationMode: "zoned",
    zones: [
      {
        x: 0,
        y: 0,
        w: 1,
        h: 0.24,
        enterStart: 0.02,
        enterEnd: 0.18,
        motion: "drop",
        liveMotion: "pulse",
      },
      {
        x: 0,
        y: 0.24,
        w: 1,
        h: 0.22,
        enterStart: 0.14,
        enterEnd: 0.3,
        motion: "pop",
        liveMotion: "pulse",
      },
      {
        x: 0,
        y: 0.46,
        w: 0.35,
        h: 0.54,
        enterStart: 0.28,
        enterEnd: 0.48,
        motion: "slideLeft",
        liveMotion: "hop",
      },
      {
        x: 0.35,
        y: 0.46,
        w: 0.32,
        h: 0.54,
        enterStart: 0.38,
        enterEnd: 0.56,
        motion: "slideUp",
        liveMotion: "wiggle",
      },
      {
        x: 0.67,
        y: 0.46,
        w: 0.33,
        h: 0.54,
        enterStart: 0.48,
        enterEnd: 0.66,
        motion: "slideRight",
        liveMotion: "hop",
      },
    ],
    sparkles: [
      { x: 0.18, y: 0.56, color: "#16A34A", start: 0.34, end: 0.66, size: 0.024 },
      { x: 0.5, y: 0.54, color: "#2563EB", start: 0.46, end: 0.78, size: 0.025 },
      { x: 0.84, y: 0.56, color: "#F59E0B", start: 0.56, end: 0.9, size: 0.024 },
    ],
  },
  {
    id: "6d-03-vamos-reciclar-juntos",
    title: "Vamos Manter a Escola Limpa",
    imageUrl:
      "/assets/aistudio/Cartaz_Sustentabilidade_Reciclagem_Moderno_Verde_c749afd4.png",
    ptNarration:
      "Vamos manter a escola limpa e reciclar juntos! Amarelo para plástico e metal, verde para vidro e azul para papel.",
    bgColor: "#2D7747",
    accentColors: ["#A3E635", "#FACC15", "#38BDF8"],
    animationMode: "kinetic",
    cameraKeyframes: [
      { at: 0.0, scale: 1.04, offsetX: 0, offsetY: 0.04, rotation: 0 },
      { at: 0.16, scale: 1.28, offsetX: 0, offsetY: 0.14, rotation: -0.016 },
      { at: 0.36, scale: 1.24, offsetX: 0, offsetY: 0.08, rotation: 0.01 },
      { at: 0.54, scale: 1.26, offsetX: -0.02, offsetY: -0.12, rotation: 0.016 },
      { at: 0.7, scale: 1.18, offsetX: 0.01, offsetY: -0.08, rotation: -0.01 },
      { at: 0.82, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
      { at: 1.0, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
    ],
    sparkles: [
      { x: 0.84, y: 0.12, color: "#BEF264", start: 0.14, end: 0.44, size: 0.025 },
      { x: 0.24, y: 0.58, color: "#FACC15", start: 0.42, end: 0.74, size: 0.024 },
      { x: 0.78, y: 0.72, color: "#38BDF8", start: 0.6, end: 0.9, size: 0.023 },
    ],
  },
  {
    id: "6d-04-capivara-reciclagem",
    title: "Reciclagem — Evitar Lixo nas Escolas",
    imageUrl:
      "/assets/aistudio/Cartaz_Sustentabilidade_Reciclagem_Moderno_Verde__1__04abd95d.png",
    ptNarration:
      "Precisamos da tua ajuda para evitar lixo e manter a escola limpa. Todos juntos cuidamos do planeta!",
    bgColor: "#3B5F2B",
    accentColors: ["#86EFAC", "#38BDF8", "#FACC15"],
    animationMode: "kinetic",
    cameraKeyframes: [
      { at: 0.0, scale: 1.04, offsetX: 0, offsetY: 0.04, rotation: 0 },
      { at: 0.16, scale: 1.28, offsetX: -0.02, offsetY: 0.14, rotation: -0.018 },
      { at: 0.38, scale: 1.28, offsetX: 0, offsetY: -0.04, rotation: 0.014 },
      { at: 0.58, scale: 1.26, offsetX: 0.02, offsetY: -0.15, rotation: -0.015 },
      { at: 0.8, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
      { at: 1.0, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
    ],
    sparkles: [
      { x: 0.82, y: 0.18, color: "#FDE047", start: 0.14, end: 0.46, size: 0.025 },
      { x: 0.5, y: 0.6, color: "#86EFAC", start: 0.36, end: 0.72, size: 0.027 },
      { x: 0.76, y: 0.88, color: "#38BDF8", start: 0.58, end: 0.9, size: 0.024 },
    ],
  },
  {
    id: "6d-05-reciclar-faz-a-diferenca",
    title: "Reciclar Faz a Diferença!",
    imageUrl: "/assets/aistudio/Post_para_Instagram_Feed_Reciclagem_f6d2517a.png",
    ptNarration:
      "Reciclar faz a diferença! Quando reciclamos uma simples garrafa, ela ganha uma nova vida. Deixa a escola limpa!",
    bgColor: "#ECEFED",
    accentColors: ["#16A34A", "#65A30D", "#22C55E"],
    animationMode: "kinetic",
    cameraKeyframes: [
      { at: 0.0, scale: 1.04, offsetX: 0, offsetY: 0.04, rotation: 0 },
      { at: 0.16, scale: 1.26, offsetX: 0, offsetY: 0.12, rotation: -0.016 },
      { at: 0.42, scale: 1.24, offsetX: 0, offsetY: -0.06, rotation: 0.014 },
      { at: 0.62, scale: 1.24, offsetX: -0.02, offsetY: -0.12, rotation: -0.012 },
      { at: 0.8, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
      { at: 1.0, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
    ],
    sparkles: [
      { x: 0.82, y: 0.22, color: "#65A30D", start: 0.16, end: 0.48, size: 0.025 },
      { x: 0.5, y: 0.66, color: "#16A34A", start: 0.42, end: 0.76, size: 0.026 },
      { x: 0.22, y: 0.82, color: "#22C55E", start: 0.6, end: 0.9, size: 0.023 },
    ],
  },
  {
    id: "6d-06-missao-escola-limpa",
    title: "Missão: Escola Limpa!",
    imageUrl:
      "/assets/aistudio/Branco_e_Verde_Moderno_Coleta_Seletiva_Reciclagem_Cartaz_f09c9e30.png",
    ptNarration:
      "Missão escola limpa! Pequenos gestos fazem uma grande escola: guarda o lixo até encontrares um caixote.",
    bgColor: "#1B4B13",
    accentColors: ["#FACC15", "#16A34A", "#38BDF8"],
    animationMode: "kinetic",
    cameraKeyframes: [
      { at: 0.0, scale: 1.04, offsetX: 0, offsetY: 0.04, rotation: 0 },
      { at: 0.16, scale: 1.28, offsetX: 0, offsetY: 0.14, rotation: -0.018 },
      { at: 0.44, scale: 1.26, offsetX: -0.03, offsetY: -0.12, rotation: 0.016 },
      { at: 0.66, scale: 1.22, offsetX: 0.02, offsetY: -0.1, rotation: -0.012 },
      { at: 0.8, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
      { at: 1.0, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
    ],
    sparkles: [
      { x: 0.84, y: 0.14, color: "#22C55E", start: 0.14, end: 0.46, size: 0.025 },
      { x: 0.7, y: 0.56, color: "#FACC15", start: 0.4, end: 0.76, size: 0.026 },
      { x: 0.26, y: 0.66, color: "#38BDF8", start: 0.56, end: 0.9, size: 0.023 },
    ],
  },
  {
    id: "6d-07-cuidar-da-escola-planeta",
    title: "Cuidar da Escola é Cuidar do Planeta!",
    imageUrl: "/assets/aistudio/cARTAZ_eSCOLA_dcc0e318.png",
    ptNarration:
      "Cuidar da escola é cuidar do planeta! Poupa água, coloca o lixo no lixo, apaga a luz e não desperdices. Pequenas atitudes mudam o mundo!",
    bgColor: "#FAFBEF",
    accentColors: ["#0EA5E9", "#F97316", "#65A30D"],
    animationMode: "kinetic",
    cameraKeyframes: [
      { at: 0.0, scale: 1.04, offsetX: 0, offsetY: 0.04, rotation: 0 },
      { at: 0.16, scale: 1.28, offsetX: 0, offsetY: 0.14, rotation: -0.016 },
      { at: 0.42, scale: 1.26, offsetX: 0.03, offsetY: -0.06, rotation: 0.014 },
      { at: 0.64, scale: 1.24, offsetX: -0.03, offsetY: -0.13, rotation: -0.014 },
      { at: 0.8, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
      { at: 1.0, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
    ],
    sparkles: [
      { x: 0.5, y: 0.14, color: "#65A30D", start: 0.14, end: 0.46, size: 0.026 },
      { x: 0.24, y: 0.52, color: "#0EA5E9", start: 0.36, end: 0.7, size: 0.024 },
      { x: 0.78, y: 0.74, color: "#F59E0B", start: 0.56, end: 0.9, size: 0.025 },
    ],
  },
  {
    id: "6d-08-missao-reciclar-vida",
    title: "Missão Reciclar é Cuidar da Vida!",
    imageUrl: "/assets/aistudio/1_9aa7869d.png",
    ptNarration:
      "Missão reciclar é cuidar da vida! Conhece os ecopontos amarelo, verde e azul e ajuda a plantar um futuro melhor.",
    bgColor: "#FEFDE6",
    accentColors: ["#FACC15", "#65A30D", "#0EA5E9"],
    animationMode: "zoned",
    zones: [
      {
        x: 0,
        y: 0,
        w: 1,
        h: 0.315,
        enterStart: 0.02,
        enterEnd: 0.18,
        motion: "drop",
        liveMotion: "pulse",
      },
      {
        x: 0,
        y: 0.315,
        w: 0.34,
        h: 0.425,
        enterStart: 0.16,
        enterEnd: 0.34,
        motion: "slideLeft",
        liveMotion: "bounce",
      },
      {
        x: 0.34,
        y: 0.315,
        w: 0.31,
        h: 0.425,
        enterStart: 0.26,
        enterEnd: 0.44,
        motion: "pop",
        liveMotion: "bounce",
      },
      {
        x: 0.65,
        y: 0.315,
        w: 0.35,
        h: 0.425,
        enterStart: 0.36,
        enterEnd: 0.54,
        motion: "slideRight",
        liveMotion: "bounce",
      },
      {
        x: 0,
        y: 0.74,
        w: 1,
        h: 0.26,
        enterStart: 0.48,
        enterEnd: 0.68,
        motion: "slideUp",
        liveMotion: "sway",
      },
    ],
    sparkles: [
      { x: 0.18, y: 0.28, color: "#F59E0B", start: 0.16, end: 0.48, size: 0.024 },
      { x: 0.5, y: 0.3, color: "#65A30D", start: 0.32, end: 0.66, size: 0.025 },
      { x: 0.84, y: 0.28, color: "#0EA5E9", start: 0.48, end: 0.86, size: 0.024 },
    ],
  },
  {
    id: "6d-09-ecoponto-verde-vidro",
    title: "Ecoponto Verde — O Que Colocar",
    imageUrl: "/assets/aistudio/ecoponto_6d_gabriel_e_carmo__1__bea2c01e.png",
    ptNarration:
      "No ecoponto verde coloca garrafas de vidro, frascos e boiões de conservas, compotas ou iogurtes.",
    bgColor: "#C6F8AE",
    accentColors: ["#16A34A", "#22C55E", "#15803D"],
    animationMode: "kinetic",
    cameraKeyframes: [
      { at: 0.0, scale: 1.04, offsetX: 0, offsetY: 0.04, rotation: 0 },
      { at: 0.16, scale: 1.26, offsetX: 0, offsetY: 0.13, rotation: -0.016 },
      { at: 0.44, scale: 1.24, offsetX: 0, offsetY: -0.04, rotation: 0.012 },
      { at: 0.64, scale: 1.24, offsetX: 0, offsetY: -0.14, rotation: -0.012 },
      { at: 0.8, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
      { at: 1.0, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
    ],
    sparkles: [
      { x: 0.26, y: 0.16, color: "#15803D", start: 0.14, end: 0.46, size: 0.025 },
      { x: 0.76, y: 0.52, color: "#16A34A", start: 0.38, end: 0.72, size: 0.024 },
      { x: 0.56, y: 0.78, color: "#22C55E", start: 0.58, end: 0.9, size: 0.025 },
    ],
  },
  {
    id: "6d-10-regra-de-ouro-verde",
    title: "Reciclar no Ecoponto Verde",
    imageUrl:
      "/assets/aistudio/Panfleto_A4_Reciclagem_Sustentabilidade_Meio_Ambiente_Verde_393fac89.png",
    ptNarration:
      "No ecoponto verde, a regra de ouro é simples: recicla garrafas e frascos de vidro, nunca loiça, cerâmica ou vidros planos.",
    bgColor: "#F9FBF7",
    accentColors: ["#65A30D", "#15803D", "#EF4444"],
    animationMode: "zoned",
    zones: [
      {
        x: 0,
        y: 0,
        w: 1,
        h: 0.308,
        enterStart: 0.02,
        enterEnd: 0.19,
        motion: "drop",
        liveMotion: "wiggle",
      },
      {
        x: 0,
        y: 0.308,
        w: 1,
        h: 0.264,
        enterStart: 0.18,
        enterEnd: 0.38,
        motion: "slideLeft",
        liveMotion: "pulse",
      },
      {
        x: 0,
        y: 0.572,
        w: 1,
        h: 0.342,
        enterStart: 0.36,
        enterEnd: 0.56,
        motion: "slideRight",
        liveMotion: "none",
      },
      {
        x: 0,
        y: 0.914,
        w: 1,
        h: 0.086,
        enterStart: 0.52,
        enterEnd: 0.68,
        motion: "slideUp",
        liveMotion: "pulse",
      },
    ],
    sparkles: [
      { x: 0.88, y: 0.1, color: "#EF4444", start: 0.14, end: 0.44, size: 0.025 },
      { x: 0.16, y: 0.75, color: "#65A30D", start: 0.42, end: 0.78, size: 0.024 },
      { x: 0.5, y: 0.92, color: "#22C55E", start: 0.6, end: 0.92, size: 0.024 },
    ],
  },
  {
    id: "6d-11-fernando-pessoa-amarelo",
    title: "Reciclagem na Escola Fernando Pessoa",
    imageUrl:
      "/assets/aistudio/Verde_Colorido_Lembrete_da_Escola_Comunicado_Escolar_Cartaz_53799521.png",
    ptNarration:
      "Reciclagem na Escola Fernando Pessoa! No ecoponto amarelo colocamos embalagens de iogurte, garrafas de plástico e latas de metal.",
    bgColor: "#DFF0CE",
    accentColors: ["#F97316", "#38BDF8", "#16A34A"],
    animationMode: "kinetic",
    cameraKeyframes: [
      { at: 0.0, scale: 1.04, offsetX: 0, offsetY: 0.04, rotation: 0 },
      { at: 0.16, scale: 1.28, offsetX: 0, offsetY: 0.14, rotation: -0.018 },
      { at: 0.42, scale: 1.26, offsetX: 0, offsetY: -0.02, rotation: 0.014 },
      { at: 0.64, scale: 1.24, offsetX: -0.03, offsetY: -0.14, rotation: -0.014 },
      { at: 0.8, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
      { at: 1.0, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
    ],
    sparkles: [
      { x: 0.16, y: 0.24, color: "#F472B6", start: 0.14, end: 0.46, size: 0.025 },
      { x: 0.52, y: 0.46, color: "#38BDF8", start: 0.38, end: 0.72, size: 0.025 },
      { x: 0.8, y: 0.82, color: "#FACC15", start: 0.58, end: 0.9, size: 0.024 },
    ],
  },
  {
    id: "6d-12-escola-limpa-maos",
    title: "Escola Limpa — Reciclagem na Escola",
    imageUrl:
      "/assets/aistudio/Cartaz_com_mensagem_sobre_a_paz_no_mundo__2__99795b0d.png",
    ptNarration:
      "Escola limpa! A reciclagem é importante para manter as escolas limpas e organizadas. Unidos protegemos a Terra!",
    bgColor: "#EAF6FC",
    accentColors: ["#16A34A", "#2563EB", "#F59E0B"],
    animationMode: "kinetic",
    cameraKeyframes: [
      { at: 0.0, scale: 1.04, offsetX: 0, offsetY: 0.04, rotation: 0 },
      { at: 0.16, scale: 1.28, offsetX: 0, offsetY: 0.14, rotation: -0.016 },
      { at: 0.44, scale: 1.26, offsetX: 0, offsetY: -0.06, rotation: 0.015 },
      { at: 0.64, scale: 1.22, offsetX: 0, offsetY: -0.13, rotation: -0.012 },
      { at: 0.8, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
      { at: 1.0, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
    ],
    sparkles: [
      { x: 0.18, y: 0.18, color: "#38BDF8", start: 0.14, end: 0.46, size: 0.025 },
      { x: 0.5, y: 0.62, color: "#16A34A", start: 0.38, end: 0.74, size: 0.026 },
      { x: 0.84, y: 0.46, color: "#F59E0B", start: 0.56, end: 0.9, size: 0.024 },
    ],
  },
  {
    id: "6d-13-ecoponto-amarelo-final",
    title: "Ecoponto Amarelo — Plástico e Metal",
    imageUrl: "/assets/aistudio/ecoponto_6d_gabriel_e_carmo_365f8542.png",
    ptNarration:
      "No ecoponto amarelo coloca embalagens de plástico e de metal, como garrafas, sacos e latas. Parabéns a todos pelo ótimo trabalho!",
    bgColor: "#FDD835",
    accentColors: ["#FFFFFF", "#16A34A", "#0284C7"],
    animationMode: "kinetic",
    cameraKeyframes: [
      { at: 0.0, scale: 1.04, offsetX: 0, offsetY: 0.04, rotation: 0 },
      { at: 0.16, scale: 1.28, offsetX: -0.04, offsetY: 0.14, rotation: -0.018 },
      { at: 0.44, scale: 1.26, offsetX: 0.03, offsetY: -0.08, rotation: 0.015 },
      { at: 0.64, scale: 1.22, offsetX: -0.03, offsetY: -0.14, rotation: -0.012 },
      { at: 0.78, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
      { at: 1.0, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
    ],
    sparkles: [
      { x: 0.76, y: 0.14, color: "#FFFFFF", start: 0.14, end: 0.46, size: 0.026 },
      { x: 0.68, y: 0.36, color: "#38BDF8", start: 0.36, end: 0.72, size: 0.025 },
      { x: 0.82, y: 0.78, color: "#16A34A", start: 0.58, end: 0.92, size: 0.026 },
    ],
  },
];

const SLIDES_6E: VideoSlideConfig[] = [
  {
    id: "6e-01-caixote-do-lixo",
    title: "A Escola Não é Um Caixote do Lixo",
    imageUrl:
      "/assets/aistudio/Verde_Utilit_rio_Passo-a-passo_para_Descarte_de_Lixo_Reciclagem_Cartaz_1e40fd51.png",
    ptNarration:
      "A escola não é um caixote do lixo! Não podemos poluir a escola, porque é um sítio de conviver.",
    bgColor: "#094A68",
    accentColors: ["#E77D55", "#F59E0B", "#86EFAC"],
    animationMode: "zoned",
    zones: [
      {
        x: 0,
        y: 0,
        w: 1,
        h: 0.24,
        enterStart: 0.02,
        enterEnd: 0.18,
        motion: "drop",
        liveMotion: "pulse",
      },
      {
        x: 0,
        y: 0.24,
        w: 1,
        h: 0.295,
        enterStart: 0.16,
        enterEnd: 0.42,
        motion: "pop",
        liveMotion: "sway",
      },
      {
        x: 0,
        y: 0.535,
        w: 1,
        h: 0.465,
        enterStart: 0.4,
        enterEnd: 0.62,
        motion: "slideUp",
        liveMotion: "pulse",
      },
    ],
    sparkles: [
      { x: 0.18, y: 0.28, color: "#86EFAC", start: 0.18, end: 0.5, size: 0.025 },
      { x: 0.5, y: 0.34, color: "#FFFFFF", start: 0.36, end: 0.72, size: 0.025 },
      { x: 0.84, y: 0.3, color: "#F59E0B", start: 0.56, end: 0.9, size: 0.024 },
    ],
  },
  {
    id: "6e-02-consumo-consciente",
    title: "Consumo Consciente — Desligue as Luzes",
    imageUrl:
      "/assets/aistudio/Cartaz_A3_Consumo_consciente_de_energia__Ilustrado_Colorido_7cff8970.png",
    ptNarration:
      "Consumo consciente! Se fores o último a sair, desliga as luzes e os aquecedores. Luzes apagadas, energia poupada!",
    bgColor: "#FAF0E6",
    accentColors: ["#E5989B", "#F59E0B", "#16A34A"],
    animationMode: "zoned",
    zones: [
      {
        x: 0,
        y: 0,
        w: 1,
        h: 0.295,
        enterStart: 0.02,
        enterEnd: 0.18,
        motion: "drop",
        liveMotion: "pulse",
      },
      {
        x: 0,
        y: 0.295,
        w: 1,
        h: 0.48,
        enterStart: 0.18,
        enterEnd: 0.42,
        motion: "pop",
        liveMotion: "sway",
      },
      {
        x: 0,
        y: 0.775,
        w: 1,
        h: 0.225,
        enterStart: 0.42,
        enterEnd: 0.64,
        motion: "slideUp",
        liveMotion: "pulse",
      },
    ],
    sparkles: [
      { x: 0.68, y: 0.38, color: "#F59E0B", start: 0.18, end: 0.54, size: 0.026 },
      { x: 0.24, y: 0.44, color: "#E5989B", start: 0.38, end: 0.74, size: 0.024 },
      { x: 0.82, y: 0.84, color: "#16A34A", start: 0.58, end: 0.9, size: 0.024 },
    ],
  },
  {
    id: "6e-03-importancia-reciclagem",
    title: "A Importância da Reciclagem",
    imageUrl:
      "/assets/aistudio/Post_para_Instagram_Divulga__o_de_Programa_de_Reciclagem_de_Lixo__1__3ed2700b.png",
    ptNarration:
      "A importância da reciclagem! Não deixes lixo no chão para não poluir o ambiente e separa cada resíduo no ecoponto certo.",
    bgColor: "#9EE593",
    accentColors: ["#16A34A", "#38BDF8", "#FACC15"],
    animationMode: "kinetic",
    cameraKeyframes: [
      { at: 0.0, scale: 1.04, offsetX: 0, offsetY: 0.04, rotation: 0 },
      { at: 0.18, scale: 1.28, offsetX: -0.04, offsetY: 0.14, rotation: -0.016 },
      { at: 0.44, scale: 1.26, offsetX: -0.03, offsetY: -0.04, rotation: 0.015 },
      { at: 0.64, scale: 1.24, offsetX: 0.02, offsetY: -0.13, rotation: -0.012 },
      { at: 0.8, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
      { at: 1.0, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
    ],
    sparkles: [
      { x: 0.82, y: 0.16, color: "#38BDF8", start: 0.14, end: 0.46, size: 0.026 },
      { x: 0.56, y: 0.44, color: "#FACC15", start: 0.36, end: 0.72, size: 0.024 },
      { x: 0.84, y: 0.78, color: "#16A34A", start: 0.58, end: 0.9, size: 0.024 },
    ],
  },
  {
    id: "6e-04-cuidar-do-planeta",
    title: "Vamos Cuidar do Planeta",
    imageUrl: "/assets/aistudio/CARTAZ_SUSTENTABILIDADE_INFANTIL_fd3c4519.png",
    ptNarration:
      "Vamos cuidar do planeta onde vivemos! Poupa água, poupa energia, cuida das plantas e recicla todos os dias.",
    bgColor: "#EEFEE7",
    accentColors: ["#0EA5E9", "#FACC15", "#16A34A"],
    animationMode: "kinetic",
    cameraKeyframes: [
      { at: 0.0, scale: 1.04, offsetX: 0, offsetY: 0.04, rotation: 0 },
      { at: 0.18, scale: 1.26, offsetX: 0.03, offsetY: 0.14, rotation: -0.016 },
      { at: 0.44, scale: 1.24, offsetX: -0.02, offsetY: 0.0, rotation: 0.014 },
      { at: 0.64, scale: 1.24, offsetX: 0, offsetY: -0.14, rotation: -0.012 },
      { at: 0.8, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
      { at: 1.0, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
    ],
    sparkles: [
      { x: 0.24, y: 0.28, color: "#0EA5E9", start: 0.16, end: 0.46, size: 0.024 },
      { x: 0.76, y: 0.26, color: "#FACC15", start: 0.32, end: 0.66, size: 0.025 },
      { x: 0.76, y: 0.56, color: "#16A34A", start: 0.54, end: 0.88, size: 0.025 },
    ],
  },
  {
    id: "6e-05-grupo-faustino",
    title: "Lixo — Separar Por Cores",
    imageUrl: "/assets/aistudio/cartaz_ec622582.png",
    ptNarration:
      "Lixo no lugar certo! Separa plástico, papel, vidro e metal para facilitar a reciclagem na nossa escola.",
    bgColor: "#EEEADC",
    accentColors: ["#EF4444", "#2563EB", "#16A34A"],
    animationMode: "zoned",
    zones: [
      {
        x: 0,
        y: 0,
        w: 1,
        h: 0.38,
        enterStart: 0.02,
        enterEnd: 0.18,
        motion: "drop",
        liveMotion: "pulse",
      },
      {
        x: 0,
        y: 0.38,
        w: 1,
        h: 0.42,
        enterStart: 0.18,
        enterEnd: 0.44,
        motion: "pop",
        liveMotion: "bounce",
      },
      {
        x: 0,
        y: 0.8,
        w: 1,
        h: 0.2,
        enterStart: 0.44,
        enterEnd: 0.64,
        motion: "slideUp",
        liveMotion: "pulse",
      },
    ],
    sparkles: [
      { x: 0.16, y: 0.56, color: "#EF4444", start: 0.24, end: 0.56, size: 0.024 },
      { x: 0.4, y: 0.56, color: "#2563EB", start: 0.38, end: 0.7, size: 0.024 },
      { x: 0.84, y: 0.56, color: "#F59E0B", start: 0.54, end: 0.88, size: 0.024 },
    ],
  },
  {
    id: "6e-06-desliga-computador",
    title: "Desliga! A Escola Agradece",
    imageUrl:
      "/assets/aistudio/Azul_Moderno_Montagem_de_Computador_Story__2__3b11df3a.png",
    ptNarration:
      "É muito importante! Quando terminares de usar o computador, desliga-o sempre. A escola agradece!",
    bgColor: "#000000",
    accentColors: ["#EAB308", "#38BDF8", "#FFFFFF"],
    animationMode: "zoned",
    zones: [
      {
        x: 0,
        y: 0,
        w: 1,
        h: 0.415,
        enterStart: 0.02,
        enterEnd: 0.2,
        motion: "drop",
        liveMotion: "pulse",
      },
      {
        x: 0,
        y: 0.415,
        w: 1,
        h: 0.215,
        enterStart: 0.2,
        enterEnd: 0.42,
        motion: "pop",
        liveMotion: "pulse",
      },
      {
        x: 0,
        y: 0.63,
        w: 1,
        h: 0.37,
        enterStart: 0.42,
        enterEnd: 0.64,
        motion: "slideUp",
        liveMotion: "sway",
      },
    ],
    sparkles: [
      { x: 0.84, y: 0.48, color: "#38BDF8", start: 0.22, end: 0.56, size: 0.026 },
      { x: 0.34, y: 0.75, color: "#EAB308", start: 0.42, end: 0.78, size: 0.025 },
      { x: 0.78, y: 0.64, color: "#FFFFFF", start: 0.58, end: 0.9, size: 0.024 },
    ],
  },
  {
    id: "6e-07-fechaste-bem-agua",
    title: "Fechaste Bem? Água é Vida",
    imageUrl: "/assets/aistudio/Cartaz_Economia_de__gua_03475520.png",
    ptNarration:
      "Fechaste bem a torneira? Água é vida! Usa somente a água quando necessário e nunca te esqueças de fechar.",
    bgColor: "#F8FCFE",
    accentColors: ["#0EA5E9", "#38BDF8", "#0284C7"],
    animationMode: "kinetic",
    cameraKeyframes: [
      { at: 0.0, scale: 1.04, offsetX: 0, offsetY: 0.04, rotation: 0 },
      { at: 0.18, scale: 1.28, offsetX: 0, offsetY: 0.14, rotation: -0.016 },
      { at: 0.44, scale: 1.28, offsetX: 0.02, offsetY: -0.02, rotation: 0.014 },
      { at: 0.64, scale: 1.24, offsetX: 0, offsetY: -0.14, rotation: -0.012 },
      { at: 0.8, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
      { at: 1.0, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
    ],
    sparkles: [
      { x: 0.58, y: 0.62, color: "#0EA5E9", start: 0.18, end: 0.52, size: 0.027 },
      { x: 0.86, y: 0.65, color: "#38BDF8", start: 0.38, end: 0.74, size: 0.025 },
      { x: 0.18, y: 0.84, color: "#0284C7", start: 0.58, end: 0.9, size: 0.025 },
    ],
  },
  {
    id: "6e-08-futuro-melhor",
    title: "Reciclar Hoje é Fazer do Amanhã Um Futuro Melhor",
    imageUrl: "/assets/aistudio/Reciclagem_Cartaz_Marrom_e_Verde_98826024.png",
    ptNarration:
      "Reciclar hoje é fazer do amanhã um futuro melhor! Recicle já. Parabéns à turma do 6.º E!",
    bgColor: "#EFE7DA",
    accentColors: ["#16A34A", "#2563EB", "#F59E0B"],
    animationMode: "kinetic",
    cameraKeyframes: [
      { at: 0.0, scale: 1.04, offsetX: 0, offsetY: 0.04, rotation: 0 },
      { at: 0.18, scale: 1.28, offsetX: 0, offsetY: 0.14, rotation: -0.016 },
      { at: 0.44, scale: 1.26, offsetX: 0, offsetY: 0.0, rotation: 0.014 },
      { at: 0.64, scale: 1.24, offsetX: 0, offsetY: -0.14, rotation: -0.012 },
      { at: 0.78, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
      { at: 1.0, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
    ],
    sparkles: [
      { x: 0.5, y: 0.22, color: "#16A34A", start: 0.14, end: 0.46, size: 0.026 },
      { x: 0.22, y: 0.74, color: "#22C55E", start: 0.36, end: 0.72, size: 0.025 },
      { x: 0.78, y: 0.74, color: "#F59E0B", start: 0.58, end: 0.92, size: 0.026 },
    ],
  },
];

const SLIDES_6F: VideoSlideConfig[] = [
  {
    id: "6f-01-cuidar-escola-importante",
    title: "Cuidar da Escola é Importante",
    imageUrl: "/assets/aistudio/Cartaz_escola_5cb955ec_p1.png",
    ptNarration:
      "Os alunos do sexto F recordam: cuidar da escola é importante. Reduz o plástico descartável, usa sacos reutilizáveis e nunca deites lixo no chão.",
    bgColor: "#C1EBF8",
    accentColors: ["#16A34A", "#0EA5E9", "#F59E0B"],
    animationMode: "kinetic",
    cameraKeyframes: [
      { at: 0.0, scale: 1.04, offsetX: 0, offsetY: 0.04, rotation: 0 },
      { at: 0.16, scale: 1.26, offsetX: 0, offsetY: 0.14, rotation: -0.015 },
      { at: 0.42, scale: 1.24, offsetX: 0.02, offsetY: -0.02, rotation: 0.014 },
      { at: 0.64, scale: 1.22, offsetX: -0.02, offsetY: -0.13, rotation: -0.012 },
      { at: 0.8, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
      { at: 1.0, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
    ],
    sparkles: [
      { x: 0.5, y: 0.24, color: "#16A34A", start: 0.14, end: 0.46, size: 0.025 },
      { x: 0.51, y: 0.58, color: "#0EA5E9", start: 0.36, end: 0.72, size: 0.026 },
      { x: 0.82, y: 0.74, color: "#F59E0B", start: 0.58, end: 0.9, size: 0.024 },
    ],
  },
  {
    id: "6f-02-lixo-na-lixeira",
    title: "Lembre de Mim! Lixo é na Lixeira!",
    imageUrl:
      "/assets/aistudio/Cartaz_divertido_ilustrativo_aviso_lixo_na_lixeira_recicl_vel_c695c5c7_p1.png",
    ptNarration:
      "Lembra-te de mim! O lixo é sempre no caixote certo. Separar cada resíduo no seu ecoponto é simples e ajuda o planeta.",
    bgColor: "#FFFFFF",
    accentColors: ["#22C55E", "#FACC15", "#0EA5E9"],
    animationMode: "kinetic",
    cameraKeyframes: [
      { at: 0.0, scale: 1.04, offsetX: 0, offsetY: 0.04, rotation: 0 },
      { at: 0.18, scale: 1.26, offsetX: -0.02, offsetY: 0.14, rotation: -0.016 },
      { at: 0.44, scale: 1.26, offsetX: 0.02, offsetY: -0.02, rotation: 0.014 },
      { at: 0.64, scale: 1.22, offsetX: 0, offsetY: -0.14, rotation: -0.012 },
      { at: 0.8, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
      { at: 1.0, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
    ],
    sparkles: [
      { x: 0.17, y: 0.16, color: "#22C55E", start: 0.14, end: 0.48, size: 0.026 },
      { x: 0.84, y: 0.42, color: "#FACC15", start: 0.36, end: 0.72, size: 0.025 },
      { x: 0.2, y: 0.64, color: "#0EA5E9", start: 0.56, end: 0.9, size: 0.024 },
    ],
  },
  {
    id: "6f-03-fazer-a-diferenca",
    title: "Tu Podes Fazer a Diferença",
    imageUrl: "/assets/aistudio/cartaz_escola__1__77706295_p1.png",
    ptNarration:
      "Tu podes fazer a diferença todos os dias. Uma escola limpa significa uma mente organizada e um ambiente mais saudável para todos.",
    bgColor: "#C5E5CB",
    accentColors: ["#0284C7", "#F472B6", "#15803D"],
    animationMode: "zoned",
    zones: [
      {
        x: 0,
        y: 0,
        w: 1,
        h: 0.82,
        enterStart: 0.02,
        enterEnd: 0.28,
        motion: "pop",
        liveMotion: "sway",
      },
      {
        x: 0,
        y: 0.82,
        w: 1,
        h: 0.18,
        enterStart: 0.28,
        enterEnd: 0.54,
        motion: "slideUp",
        liveMotion: "pulse",
      },
    ],
    sparkles: [
      { x: 0.5, y: 0.18, color: "#F472B6", start: 0.16, end: 0.48, size: 0.025 },
      { x: 0.48, y: 0.45, color: "#0284C7", start: 0.36, end: 0.72, size: 0.026 },
      { x: 0.88, y: 0.86, color: "#15803D", start: 0.58, end: 0.9, size: 0.024 },
    ],
  },
  {
    id: "6f-04-atencao-vermelho",
    title: "Atenção — Não Deitar o Lixo no Chão!",
    imageUrl: "/assets/aistudio/Cartaz_escola__2__f9a49cd7_p1.png",
    ptNarration:
      "Atenção! Não deites lixo no chão. Coloca sempre os resíduos no caixote do lixo e recicla para proteger a nossa escola.",
    bgColor: "#FFFFFF",
    accentColors: ["#EF4444", "#16A34A", "#F59E0B"],
    animationMode: "zoned",
    zones: [
      {
        x: 0,
        y: 0,
        w: 1,
        h: 0.415,
        enterStart: 0.02,
        enterEnd: 0.24,
        motion: "drop",
        liveMotion: "pulse",
      },
      {
        x: 0,
        y: 0.415,
        w: 1,
        h: 0.585,
        enterStart: 0.24,
        enterEnd: 0.52,
        motion: "slideUp",
        liveMotion: "sway",
      },
    ],
    sparkles: [
      { x: 0.21, y: 0.51, color: "#16A34A", start: 0.18, end: 0.52, size: 0.025 },
      { x: 0.52, y: 0.34, color: "#EF4444", start: 0.36, end: 0.7, size: 0.025 },
      { x: 0.8, y: 0.62, color: "#F59E0B", start: 0.56, end: 0.9, size: 0.024 },
    ],
  },
  {
    id: "6f-05-fernando-pessoa-meio-ambiente",
    title: "Escola Fernando Pessoa — Reciclar = Ajudar",
    imageUrl: "/assets/aistudio/Cartaz_escola__1__c59f11e9_p1.png",
    ptNarration:
      "Na Escola Fernando Pessoa, reciclar é ajudar o meio ambiente. Ajuda a tua escola a mudar o mundo com pequenos gestos.",
    bgColor: "#F4F5EA",
    accentColors: ["#16A34A", "#22C55E", "#65A30D"],
    animationMode: "zoned",
    zones: [
      {
        x: 0,
        y: 0,
        w: 1,
        h: 0.108,
        enterStart: 0.02,
        enterEnd: 0.18,
        motion: "drop",
        liveMotion: "pulse",
      },
      {
        x: 0,
        y: 0.108,
        w: 1,
        h: 0.728,
        enterStart: 0.18,
        enterEnd: 0.44,
        motion: "pop",
        liveMotion: "sway",
      },
      {
        x: 0,
        y: 0.836,
        w: 1,
        h: 0.164,
        enterStart: 0.44,
        enterEnd: 0.64,
        motion: "slideUp",
        liveMotion: "pulse",
      },
    ],
    sparkles: [
      { x: 0.24, y: 0.34, color: "#16A34A", start: 0.16, end: 0.48, size: 0.025 },
      { x: 0.78, y: 0.44, color: "#22C55E", start: 0.38, end: 0.72, size: 0.025 },
      { x: 0.64, y: 0.9, color: "#65A30D", start: 0.58, end: 0.9, size: 0.024 },
    ],
  },
  {
    id: "6f-06-cuidar-da-vida",
    title: "Cuidar da Escola é Cuidar da Vida",
    imageUrl: "/assets/aistudio/CARTAZ_SUSTENTABILIDADE_INFANTIL_cb8d28bb_p1.png",
    ptNarration:
      "Cuidar da escola é cuidar da vida. Poupa a água e deita sempre o lixo no caixote para manter o nosso planeta feliz.",
    bgColor: "#FFFDE6",
    accentColors: ["#EF4444", "#0EA5E9", "#16A34A"],
    animationMode: "kinetic",
    cameraKeyframes: [
      { at: 0.0, scale: 1.04, offsetX: 0, offsetY: 0.04, rotation: 0 },
      { at: 0.18, scale: 1.26, offsetX: 0, offsetY: 0.14, rotation: -0.015 },
      { at: 0.44, scale: 1.24, offsetX: 0.03, offsetY: -0.04, rotation: 0.014 },
      { at: 0.64, scale: 1.22, offsetX: -0.03, offsetY: -0.1, rotation: -0.012 },
      { at: 0.8, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
      { at: 1.0, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
    ],
    sparkles: [
      { x: 0.17, y: 0.46, color: "#0EA5E9", start: 0.16, end: 0.48, size: 0.025 },
      { x: 0.49, y: 0.51, color: "#EF4444", start: 0.36, end: 0.72, size: 0.026 },
      { x: 0.84, y: 0.6, color: "#16A34A", start: 0.56, end: 0.9, size: 0.025 },
    ],
  },
  {
    id: "6f-07-lixo-no-chao-nao",
    title: "Lixo no Chão? Não!",
    imageUrl: "/assets/aistudio/Lixo_no_ch_o_n_o_faf8fe35_p1.png",
    ptNarration:
      "Lixo no chão? Não! O meio ambiente também tem vida, por isso usa sempre o caixote do lixo e separa o que é reciclável.",
    bgColor: "#FFFFFF",
    accentColors: ["#16A34A", "#22C55E", "#F59E0B"],
    animationMode: "zoned",
    zones: [
      {
        x: 0,
        y: 0,
        w: 1,
        h: 0.215,
        enterStart: 0.02,
        enterEnd: 0.18,
        motion: "drop",
        liveMotion: "pulse",
      },
      {
        x: 0,
        y: 0.215,
        w: 1,
        h: 0.695,
        enterStart: 0.18,
        enterEnd: 0.46,
        motion: "pop",
        liveMotion: "sway",
      },
      {
        x: 0,
        y: 0.91,
        w: 1,
        h: 0.09,
        enterStart: 0.46,
        enterEnd: 0.64,
        motion: "slideUp",
        liveMotion: "pulse",
      },
    ],
    sparkles: [
      { x: 0.52, y: 0.4, color: "#16A34A", start: 0.16, end: 0.48, size: 0.026 },
      { x: 0.87, y: 0.48, color: "#22C55E", start: 0.36, end: 0.72, size: 0.025 },
      { x: 0.76, y: 0.68, color: "#F59E0B", start: 0.58, end: 0.9, size: 0.024 },
    ],
  },
  {
    id: "6f-08-reciclagem-mundo-limpo",
    title: "A Reciclagem Torna o Mundo Melhor",
    imageUrl: "/assets/aistudio/A_reciclagem_4e02e91b.png",
    ptNarration:
      "Se todos ajudarmos, tornamos o mundo mais limpo. A reciclagem feita em equipa torna a nossa escola e o planeta num lugar melhor.",
    bgColor: "#FBF7EC",
    accentColors: ["#65A30D", "#F43F5E", "#16A34A"],
    animationMode: "kinetic",
    cameraKeyframes: [
      { at: 0.0, scale: 1.04, offsetX: 0, offsetY: 0.04, rotation: 0 },
      { at: 0.18, scale: 1.26, offsetX: 0, offsetY: 0.14, rotation: -0.015 },
      { at: 0.44, scale: 1.24, offsetX: -0.02, offsetY: -0.02, rotation: 0.014 },
      { at: 0.64, scale: 1.22, offsetX: 0.02, offsetY: -0.14, rotation: -0.012 },
      { at: 0.8, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
      { at: 1.0, scale: 1.0, offsetX: 0, offsetY: 0, rotation: 0 },
    ],
    sparkles: [
      { x: 0.16, y: 0.24, color: "#65A30D", start: 0.16, end: 0.48, size: 0.024 },
      { x: 0.43, y: 0.64, color: "#16A34A", start: 0.36, end: 0.72, size: 0.025 },
      { x: 0.69, y: 0.64, color: "#F43F5E", start: 0.56, end: 0.9, size: 0.025 },
    ],
  },
  {
    id: "6f-09-cuida-da-escola-final",
    title: "Cuida da Escola — Turma 6.º F",
    imageUrl: "/assets/aistudio/Cartaz_escola_87a40e5c.png",
    ptNarration:
      "Cuida da escola, porque a tua escola merece estar limpa! Juntos, na turma do sexto F, vamos reciclar e construir um futuro mais verde.",
    bgColor: "#FDBF57",
    accentColors: ["#16A34A", "#FACC15", "#EF4444"],
    animationMode: "zoned",
    zones: [
      {
        x: 0,
        y: 0,
        w: 1,
        h: 0.408,
        enterStart: 0.02,
        enterEnd: 0.18,
        motion: "drop",
        liveMotion: "pulse",
      },
      {
        x: 0,
        y: 0.408,
        w: 0.46,
        h: 0.307,
        enterStart: 0.16,
        enterEnd: 0.34,
        motion: "slideLeft",
        liveMotion: "sway",
      },
      {
        x: 0.46,
        y: 0.408,
        w: 0.54,
        h: 0.307,
        enterStart: 0.24,
        enterEnd: 0.42,
        motion: "slideRight",
        liveMotion: "pulse",
      },
      {
        x: 0,
        y: 0.715,
        w: 0.318,
        h: 0.285,
        enterStart: 0.36,
        enterEnd: 0.54,
        motion: "slideUp",
        liveMotion: "bounce",
      },
      {
        x: 0.318,
        y: 0.715,
        w: 0.264,
        h: 0.285,
        enterStart: 0.44,
        enterEnd: 0.62,
        motion: "slideUp",
        liveMotion: "bounce",
      },
      {
        x: 0.582,
        y: 0.715,
        w: 0.418,
        h: 0.285,
        enterStart: 0.52,
        enterEnd: 0.7,
        motion: "slideUp",
        liveMotion: "bounce",
      },
    ],
    sparkles: [
      { x: 0.19, y: 0.74, color: "#16A34A", start: 0.22, end: 0.56, size: 0.025 },
      { x: 0.45, y: 0.74, color: "#FFFFFF", start: 0.42, end: 0.76, size: 0.026 },
      { x: 0.71, y: 0.74, color: "#EF4444", start: 0.6, end: 0.94, size: 0.025 },
    ],
  },
];

export const CLASS_COLLECTIONS: ClassVideoCollection[] = [
  {
    id: "6A",
    label: "Turma 6.º A",
    shortLabel: "6.º A",
    exportFileName: "trabalhos-6A-reciclagem-pt.webm",
    prebuiltAudioUrl: "/assets/audio/turma-6A-pt.mp3",
    slides: SLIDES_6A,
  },
  {
    id: "6B",
    label: "Turma 6.º B",
    shortLabel: "6.º B",
    exportFileName: "trabalhos-6B-reciclagem-pt.webm",
    prebuiltAudioUrl: "/assets/audio/turma-6B-pt.mp3",
    slides: SLIDES_6B,
  },
  {
    id: "6D",
    label: "Turma 6.º D",
    shortLabel: "6.º D",
    exportFileName: "trabalhos-6D-reciclagem-pt.webm",
    prebuiltAudioUrl: "/assets/audio/turma-6D-pt.mp3",
    slides: SLIDES_6D,
  },
  {
    id: "6E",
    label: "Turma 6.º E",
    shortLabel: "6.º E",
    exportFileName: "trabalhos-6E-reciclagem-pt.webm",
    prebuiltAudioUrl: "/assets/audio/turma-6E-pt.mp3",
    slides: SLIDES_6E,
  },
  {
    id: "6F",
    label: "Turma 6.º F",
    shortLabel: "6.º F",
    exportFileName: "trabalhos-6F-reciclagem-pt.webm",
    prebuiltAudioUrl: "/assets/audio/turma-6F-pt.mp3",
    slides: SLIDES_6F,
  },
];

export function getClassCollection(id: ClassId): ClassVideoCollection {
  return CLASS_COLLECTIONS.find((c) => c.id === id) ?? CLASS_COLLECTIONS[0];
}

export function parseClassId(value: string | null | undefined): ClassId {
  const normalized = (value ?? "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (normalized === "6B" || normalized === "B") return "6B";
  if (normalized === "6D" || normalized === "D") return "6D";
  if (normalized === "6E" || normalized === "E") return "6E";
  if (normalized === "6F" || normalized === "F") return "6F";
  return "6A";
}

export const VIDEO_SLIDES: VideoSlideConfig[] = SLIDES_6A;
