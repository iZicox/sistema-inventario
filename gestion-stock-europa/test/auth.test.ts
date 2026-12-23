/// <reference types="vite/client" />
import { applyD1Migrations } from "cloudflare:test";
import { env, exports } from "cloudflare:workers";
import { sign } from "hono/jwt";
import { beforeAll, beforeEach, describe, expect, it } from "vite-plus/test";
import { createDb } from "../src/db/client.ts";
import { refreshTokens, users } from "../src/db/schema.ts";
import { passwordHasher } from "../src/hashers/password-hasher.ts";

const files = import.meta.glob<string>("../migrations/*.sql", {
	query: "?raw",
	import: "default",
	eager: true,
});
const db = createDb(env.DB);
const EMAIL = "admin@example.com";
const PASSWORD = "contraseña-de-prueba";
let passwordHash = "";

async function request(path: string, init: RequestInit = {}) {
	return await exports.default.fetch(`https://example.com/api/auth${path}`, init);
}

async function login(email = EMAIL, password = PASSWORD) {
	return await request("/login", { method: "POST", body: JSON.stringify({ email, password }) });
}

function cookieOf(response: Response) {
	return response.headers.get("Set-Cookie")?.split(";")[0] ?? "";
}

async function refresh(cookie: string) {
	return await request("/refresh", { method: "POST", headers: { Cookie: cookie } });
}

async function me(token: string) {
	return await request("/me", { headers: { Authorization: `Bearer ${token}` } });
}

beforeAll(async () => {
	const migrations = Object.entries(files)
		.toSorted(([a], [b]) => a.localeCompare(b))
		.map(([name, content]) => ({ name, queries: content.split("--> statement-breakpoint") }));
	await applyD1Migrations(env.DB, migrations);
	passwordHash = await passwordHasher.hash(PASSWORD);
});

beforeEach(async () => {
	await db.delete(refreshTokens);
	await db.delete(users);
	await db.insert(users).values({ email: EMAIL, name: "Admin", role: "admin", passwordHash });
});

describe("login", () => {
	it("devuelve el access token y guarda el refresh token en una cookie segura", async () => {
		const response = await login(" ADMIN@example.com ");
		expect(response.status).toBe(200);
		const text = await response.text();
		expect(JSON.parse(text)).toMatchObject({ expiresIn: 900, user: { email: EMAIL } });
		expect(text).not.toContain("refreshToken");
		expect(text).not.toContain(passwordHash);

		const cookie = response.headers.get("Set-Cookie") ?? "";
		for (const attribute of [
			"Max-Age=604800",
			"Path=/api/auth",
			"HttpOnly",
			"Secure",
			"SameSite=Strict",
		]) {
			expect(cookie).toContain(attribute);
		}
	});

	it("no distingue entre email inexistente, contraseña incorrecta y usuario bloqueado", async () => {
		const wrongPassword = await login(EMAIL, "incorrecta");
		const unknownEmail = await login("nadie@example.com");
		await db.update(users).set({ isActive: false });
		const blocked = await login();
		const bodies = await Promise.all(
			[wrongPassword, unknownEmail, blocked].map(async (response) => {
				expect(response.status).toBe(401);
				return await response.text();
			}),
		);
		expect(new Set(bodies).size).toBe(1);
	});

	it("rechaza un cuerpo que no es válido", async () => {
		const response = await request("/login", { method: "POST", body: "{" });
		expect(response.status).toBe(400);
	});
});

describe("refresh", () => {
	it("renueva la sesión y cada token solo sirve una vez", async () => {
		const first = cookieOf(await login());
		const response = await refresh(first);
		expect(response.status).toBe(200);
		const second = cookieOf(response);
		expect(second).not.toBe(first);

		expect((await refresh(first)).status).toBe(401);
		expect((await refresh(second)).status).toBe(200);
	});

	it("rechaza un token caducado, un usuario bloqueado y la falta de cookie", async () => {
		const expired = cookieOf(await login());
		await db.update(refreshTokens).set({ expiresAt: Date.now() - 1 });
		expect((await refresh(expired)).status).toBe(401);

		const blocked = cookieOf(await login());
		await db.update(users).set({ isActive: false });
		expect((await refresh(blocked)).status).toBe(401);

		expect((await refresh("")).status).toBe(401);
	});
});

describe("secreto del refresh token", () => {
	it("no guarda el secreto y rechaza uno incorrecto sin cerrar la sesión", async () => {
		const cookie = cookieOf(await login());
		const [id = "", secret = ""] = cookie.replace("refresh_token=", "").split(".");
		const stored = await db.select().from(refreshTokens).get();
		expect(stored?.id).toBe(id);
		expect(stored?.tokenHash).not.toContain(secret);

		expect((await refresh(`refresh_token=${id}.${"0".repeat(64)}`)).status).toBe(401);
		expect((await refresh(`refresh_token=${id}`)).status).toBe(401);
		expect((await refresh(cookie)).status).toBe(200);
	});

	it("solo deja usar el token una vez aunque lleguen dos peticiones juntas", async () => {
		const cookie = cookieOf(await login());
		const responses = await Promise.all([refresh(cookie), refresh(cookie)]);
		expect(responses.map(({ status }) => status).toSorted((a, b) => a - b)).toEqual([200, 401]);
	});
});

describe("logout", () => {
	it("invalida el refresh token y borra la cookie", async () => {
		const cookie = cookieOf(await login());
		const response = await request("/logout", { method: "POST", headers: { Cookie: cookie } });
		expect(response.status).toBe(204);
		expect(response.headers.get("Set-Cookie")).toContain("Max-Age=0");
		expect((await refresh(cookie)).status).toBe(401);
	});
});

describe("me", () => {
	it("devuelve el usuario con un access token válido", async () => {
		const { accessToken } = await (await login()).json<{ accessToken: string }>();
		const response = await me(accessToken);
		expect(response.status).toBe(200);
		expect(await response.json()).toMatchObject({ user: { email: EMAIL, role: "admin" } });
	});

	it("rechaza tokens ausentes, caducados o firmados con otra clave", async () => {
		const exp = Math.floor(Date.now() / 1000);
		const expired = await sign({ sub: "1", role: "admin", exp: exp - 1 }, env.JWT_SECRET, "HS256");
		const forged = await sign({ sub: "1", role: "admin", exp: exp + 60 }, "otra-clave", "HS256");
		expect((await request("/me")).status).toBe(401);
		expect((await me(expired)).status).toBe(401);
		expect((await me(forged)).status).toBe(401);
	});
});
