export const POSTER_IMAGE_URL = "/assets/aistudio/aten__o_fef4deef.jpg";

export type ScriptPresetId = "campanha" | "curta" | "escolar";

export type ScriptPreset = {
  id: ScriptPresetId;
  label: string;
  description: string;
  text: string;
};

export const SCRIPT_PRESETS: ScriptPreset[] = [
  {
    id: "campanha",
    label: "Campanha",
    description: "Mensagem completa com referência aos três ecopontos.",
    text: "Atenção! Pára de poluir! O planeta agradece! Coloca cada resíduo no ecoponto certo: vidro no verde, papel no azul e embalagens no amarelo. Juntos, fazemos a diferença!",
  },
  {
    id: "curta",
    label: "Direta",
    description: "Spot curto e direto para redes sociais ou ecrãs públicos.",
    text: "Atenção! Pára de poluir! O planeta agradece! Reciclar é um pequeno gesto com um grande impacto.",
  },
  {
    id: "escolar",
    label: "Escolar",
    description: "Tom dinâmico pensado para salas de aula e eco-escolas.",
    text: "Atenção, malta! Pára de poluir, porque o nosso planeta agradece! Quando reciclas no ecoponto verde, azul e amarelo, estás a proteger a natureza e os oceanos. Contamos contigo!",
  },
];

export type VoiceOptionId = "Kore" | "Puck" | "Zephyr" | "Charon";

export type VoiceOption = {
  id: VoiceOptionId;
  name: string;
  role: string;
  stylePrompt: string;
};

export const VOICE_OPTIONS: VoiceOption[] = [
  {
    id: "Kore",
    name: "Clara",
    role: "Expressiva e próxima",
    stylePrompt: "Voz feminina jovem, alegre, acolhedora e muito clara para campanha ambiental",
  },
  {
    id: "Puck",
    name: "Tiago",
    role: "Enérgica e dinâmica",
    stylePrompt: "Voz masculina jovem, entusiasmada, dinâmica e positiva para anúncio de sensibilização",
  },
  {
    id: "Zephyr",
    name: "Inês",
    role: "Suave e pedagógica",
    stylePrompt: "Voz feminina calma, didática, simpática e inspiradora para crianças e escolas",
  },
  {
    id: "Charon",
    name: "Diogo",
    role: "Firme e radiofónica",
    stylePrompt: "Voz masculina de locutor de rádio português, confiante, quente e apelativa",
  },
];

export type AnimationActId = "alerta" | "mensagem" | "ecopontos" | "fecho";

export type AnimationAct = {
  id: AnimationActId;
  indexLabel: string;
  title: string;
  summary: string;
  startRatio: number;
  endRatio: number;
};

export const ANIMATION_ACTS: AnimationAct[] = [
  {
    id: "alerta",
    indexLabel: "01",
    title: "Alerta e Megafone",
    summary: "Entrada do cartaz, ondas sonoras no megafone e destaque em «Atenção».",
    startRatio: 0.0,
    endRatio: 0.2,
  },
  {
    id: "mensagem",
    indexLabel: "02",
    title: "Mensagem Central",
    summary: "Aparição cinética das linhas «Pára de Poluir! O Planeta Agradece!».",
    startRatio: 0.2,
    endRatio: 0.48,
  },
  {
    id: "ecopontos",
    indexLabel: "03",
    title: "Ação nos Ecopontos",
    summary: "Entrada da personagem com a garrafa e destaque sequencial nos ecopontos.",
    startRatio: 0.48,
    endRatio: 0.82,
  },
  {
    id: "fecho",
    indexLabel: "04",
    title: "O Planeta Agradece",
    summary: "Composição completa do cartaz em harmonia com brilho ambiental.",
    startRatio: 0.82,
    endRatio: 1.0,
  },
];

export type EcopontoInfo = {
  id: "verde" | "azul" | "amarelo";
  label: string;
  color: string;
  centerXRatio: number;
  centerYRatio: number;
};

export const ECOPONTOS: EcopontoInfo[] = [
  {
    id: "verde",
    label: "Vidro",
    color: "#69B028",
    centerXRatio: 0.305,
    centerYRatio: 0.865,
  },
  {
    id: "azul",
    label: "Papel",
    color: "#3F8AE2",
    centerXRatio: 0.472,
    centerYRatio: 0.865,
  },
  {
    id: "amarelo",
    label: "Embalagens",
    color: "#F3AD07",
    centerXRatio: 0.642,
    centerYRatio: 0.865,
  },
];
