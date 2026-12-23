import { describe, expect, it } from "vite-plus/test";
import { BcryptHasher } from "../src/hashers/bcrypt.hasher.ts";
import { Pbkdf2Hasher } from "../src/hashers/pbkdf2.hasher.ts";
import { Sha256Hasher } from "../src/hashers/sha256.hasher.ts";

const PASSWORD = "contraseña-de-prueba";
const bcrypt = new BcryptHasher();
const pbkdf2 = new Pbkdf2Hasher();

describe.each([
	{ name: "bcrypt", hasher: bcrypt, other: pbkdf2 },
	{ name: "pbkdf2", hasher: pbkdf2, other: bcrypt },
])("$name", ({ hasher, other }) => {
	it("acepta la contraseña correcta y rechaza la incorrecta", async () => {
		const hash = await hasher.hash(PASSWORD);
		expect(hash).not.toContain(PASSWORD);
		expect(await hasher.compare(PASSWORD, hash)).toBe(true);
		expect(await hasher.compare("incorrecta", hash)).toBe(false);
	});

	it("genera un hash distinto cada vez", async () => {
		expect(await hasher.hash(PASSWORD)).not.toBe(await hasher.hash(PASSWORD));
	});

	it("rechaza un hash de otra implementación", async () => {
		expect(await hasher.compare(PASSWORD, await other.hash(PASSWORD))).toBe(false);
	});
});

it("sha256 acepta el valor correcto y rechaza el resto", async () => {
	const sha256 = new Sha256Hasher();
	const hash = await sha256.hash("secreto");
	expect(await sha256.compare("secreto", hash)).toBe(true);
	expect(await sha256.compare("otro", hash)).toBe(false);
	expect(await sha256.compare("secreto", await bcrypt.hash("secreto"))).toBe(false);
});

it("bcrypt rechaza contraseñas de más de 72 bytes", async () => {
	await expect(bcrypt.hash("a".repeat(73))).rejects.toThrow(RangeError);
	expect(await bcrypt.compare("a".repeat(73), await bcrypt.hash("a".repeat(72)))).toBe(false);
});
