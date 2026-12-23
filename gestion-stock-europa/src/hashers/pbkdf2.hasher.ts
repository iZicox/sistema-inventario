import { fromHex, toHex } from "../lib/hex.ts";
import type { Hasher } from "../types.ts";

// Workers admite como máximo 100.000 iteraciones de PBKDF2.
const ITERATIONS = 100_000;
const SALT_BYTES = 16;
const HASH_BITS = 256;

async function derive(
	password: string,
	salt: Uint8Array<ArrayBuffer>,
	iterations: number,
): Promise<Uint8Array<ArrayBuffer>> {
	const key = await crypto.subtle.importKey(
		"raw",
		new TextEncoder().encode(password),
		"PBKDF2",
		false,
		["deriveBits"],
	);
	const bits = await crypto.subtle.deriveBits(
		{ name: "PBKDF2", hash: "SHA-512", salt, iterations },
		key,
		HASH_BITS,
	);
	return new Uint8Array(bits);
}

export class Pbkdf2Hasher implements Hasher {
	/** Formato: `iteraciones:salt:hash`, con salt y hash en hexadecimal. */
	async hash(password: string): Promise<string> {
		const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
		const hash = await derive(password, salt, ITERATIONS);
		return `${ITERATIONS}:${toHex(salt)}:${toHex(hash)}`;
	}

	async compare(password: string, stored: string): Promise<boolean> {
		const [iterations, salt, hash] = stored.split(":");
		if (!iterations || !salt || !hash) {
			return false;
		}
		const expected = fromHex(hash);
		const actual = await derive(password, fromHex(salt), Number(iterations));
		return (
			expected.byteLength === actual.byteLength && crypto.subtle.timingSafeEqual(expected, actual)
		);
	}
}
