import type { Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { BadRequestError, UnauthorizedError } from "../errors.ts";
import { factory } from "../factory.ts";
import { loginSchema } from "../schemas.ts";
import type { AuthService } from "../services/auth.service.ts";
import { REFRESH_TOKEN_SECONDS } from "../services/auth.service.ts";
import type { AppEnv, Session } from "../types.ts";

const REFRESH_COOKIE = "refresh_token";
// La cookie solo viaja a las rutas de autenticación.
const COOKIE_PATH = "/api/auth";

function sendSession(c: Context<AppEnv>, { refreshToken, ...body }: Session) {
	setCookie(c, REFRESH_COOKIE, refreshToken, {
		httpOnly: true,
		secure: true,
		sameSite: "Strict",
		path: COOKIE_PATH,
		maxAge: REFRESH_TOKEN_SECONDS,
	});
	return c.json(body);
}

export class AuthController {
	readonly #authService: AuthService;

	constructor(authService: AuthService) {
		this.#authService = authService;
	}

	readonly login = factory.defineHandler(async (c) => {
		const body = loginSchema.safeParse(await c.req.json().catch(() => null));
		if (!body.success) {
			throw new BadRequestError("Email o contraseña con formato incorrecto");
		}
		return sendSession(c, await this.#authService.login(body.data.email, body.data.password));
	});

	readonly refresh = factory.defineHandler(async (c) => {
		const refreshToken = getCookie(c, REFRESH_COOKIE);
		if (!refreshToken) {
			throw new UnauthorizedError("Sesión no válida o caducada");
		}
		// Si falla no se borra la cookie: otra pestaña puede haberla renovado a la vez.
		return sendSession(c, await this.#authService.refresh(refreshToken));
	});

	readonly logout = factory.defineHandler(async (c) => {
		const refreshToken = getCookie(c, REFRESH_COOKIE);
		if (refreshToken) {
			await this.#authService.logout(refreshToken);
		}
		deleteCookie(c, REFRESH_COOKIE, { path: COOKIE_PATH, secure: true });
		return c.body(null, 204);
	});

	readonly me = factory.defineHandler(async (c) => {
		return c.json({ user: await this.#authService.getUser(c.get("auth").userId) });
	});
}
