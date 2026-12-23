import { exports } from "cloudflare:workers";
import { HTTPException } from "hono/http-exception";
import { afterEach, expect, it, vi } from "vite-plus/test";
import { ConflictError } from "../src/errors.ts";
import { factory } from "../src/factory.ts";
import { ErrorMiddleware } from "../src/middlewares/error.middleware.ts";

function appThatThrows(error: Error) {
	const app = factory.createApp();
	app.onError(new ErrorMiddleware().handleError);
	app.get("/", () => {
		throw error;
	});
	return app;
}

afterEach(() => {
	vi.restoreAllMocks();
});

it.each(["/no-existe", "/api/no-existe", "/api/auth/no-existe"])(
	"responde 404 en JSON para %s",
	async (path) => {
		const response = await exports.default.fetch(`https://example.com${path}`);
		expect(response.status).toBe(404);
		expect(await response.json()).toEqual({ error: `Ruta no encontrada: GET ${path}` });
	},
);

it("responde con el estado y el mensaje del error personalizado", async () => {
	const response = await appThatThrows(new ConflictError("SKU repetido")).request("/");
	expect(response.status).toBe(409);
	expect(await response.json()).toEqual({ error: "SKU repetido" });
});

it("responde en JSON a las HTTPException de Hono", async () => {
	const response = await appThatThrows(new HTTPException(413)).request("/");
	expect(response.status).toBe(413);
	expect(await response.json()).toEqual({ error: "Error en la petición" });
});

it("oculta el detalle de un error inesperado y lo registra", async () => {
	const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
	const error = new Error("detalle interno");
	const response = await appThatThrows(error).request("/");
	expect(response.status).toBe(500);
	expect(await response.json()).toEqual({ error: "Error interno del servidor" });
	expect(log).toHaveBeenCalledWith(error);
});
