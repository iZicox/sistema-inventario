import type { AuthController } from "../controllers/auth.controller.ts";
import { factory } from "../factory.ts";
import type { AuthMiddleware } from "../middlewares/auth.middleware.ts";

export class AuthRoutes {
	readonly router = factory.createApp();

	constructor(controller: AuthController, middleware: AuthMiddleware) {
		this.router.post("/login", controller.login);
		this.router.post("/refresh", controller.refresh);
		this.router.post("/logout", controller.logout);
		this.router.get("/me", middleware.authenticate, controller.me);
	}
}
