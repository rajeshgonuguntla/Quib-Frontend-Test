/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_STUDIO_API_MODE?: string;
  /** Same-origin path or URL for Cubie in /code. Empty uses the practice assistant. */
  readonly VITE_CODE_ASSISTANT_URL?: string;
}
