type VoculisMode = "fixture" | "live";

type VoculisConfig = {
  apiBaseUrl: string | null;
  apiKey: string | null;
  mode: VoculisMode;
};

const apiBaseUrl = import.meta.env.VITE_VOCULIS_API_BASE_URL?.trim() || null;
const apiKey = import.meta.env.VITE_VOCULIS_API_KEY?.trim() || null;

export const voculisConfig: VoculisConfig = {
  apiBaseUrl,
  apiKey,
  mode: apiBaseUrl && apiKey ? "live" : "fixture",
};
