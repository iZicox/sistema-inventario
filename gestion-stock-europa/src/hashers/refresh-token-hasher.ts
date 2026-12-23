import type { Hasher } from "../types.ts";
import { Sha256Hasher } from "./sha256.hasher.ts";

/** Implementación para los refresh tokens. Se cambia solo aquí. */
export const refreshTokenHasher: Hasher = new Sha256Hasher();
