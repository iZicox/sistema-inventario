import type { Hasher } from "../types.ts";
import { Pbkdf2Hasher } from "./pbkdf2.hasher.ts";

/** Implementación para las contraseñas: la usan la API y `scripts/create-user.mjs`. Se cambia solo aquí. */
export const passwordHasher: Hasher = new Pbkdf2Hasher();
