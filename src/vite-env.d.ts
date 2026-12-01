/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_STUDIO_API_MODE?: string;
  /** `live` posts Cubie chat to POST /api/code/assistant. Anything else uses the in-browser mock. */
  readonly VITE_CODE_ASSISTANT_MODE?: string;
}
