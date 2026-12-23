import { fromHex, toHex } from "../lib/hex.ts";
import type { Hasher } from "../types.ts";

async function digest(value: string): Promise<Uint8Array<ArrayBuffer>> {
	return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
}

/** Rápido y sin salt: solo para valores largos y aleatorios. Nunca para contraseñas. */
export class Sha256Hasher implements Hasher {
	async hash(value: string): Promise<string> {
		return toHex(await digest(value));
	}

	async compare(value: string, hash: string): Promise<boolean> {
		const expected = fromHex(hash);
		const actual = await digest(value);
		return (
			expected.byteLength === actual.byteLength && crypto.subtle.timingSafeEqual(expected, actual)
		);
	}
}
