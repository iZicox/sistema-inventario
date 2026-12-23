import { UnauthorizedError } from "../errors.ts";
import { factory } from "../factory.ts";
import type { TokenService } from "../services/token.service.ts";

export class AuthMiddleware {
	readonly #tokenService: TokenService;

	constructor(tokenService: TokenService) {
		this.#tokenService = tokenService;
	}

	readonly authenticate = factory.defineMiddleware(async (c, next) => {
		const [scheme, token] = c.req.header("Authorization")?.split(" ") ?? [];
		const payload =
			scheme?.toLowerCase() === "bearer" && token
				? await this.#tokenService.verifyAccessToken(token)
				: null;
		if (!payload) {
			throw new UnauthorizedError("Token no válido o caducado");
		}

		c.set("auth", payload);
		await next();
	});
}
