import type { ErrorHandler, NotFoundHandler } from "hono";
import type { HTTPException } from "hono/http-exception";
import { NotFoundError } from "../errors.ts";
import type { AppEnv } from "../types.ts";

/** Errores personalizados y HTTPException de Hono. */
function isHttpException(error: Error): error is HTTPException {
	return "getResponse" in error;
}

export class ErrorMiddleware {
	/** URL sin ruta: lanza el error para que responda `handleError`, como los demás. */
	readonly handleNotFound: NotFoundHandler<AppEnv> = (c) => {
		throw new NotFoundError(`Ruta no encontrada: ${c.req.method} ${c.req.path}`);
	};

	readonly handleError: ErrorHandler<AppEnv> = (error, c) => {
		// Error controlado: su mensaje está pensado para el cliente.
		if (isHttpException(error)) {
			return c.json({ error: error.message || "Error en la petición" }, error.status);
		}

		// Error inesperado: el detalle solo va a los logs.
		console.error(error);
		return c.json({ error: "Error interno del servidor" }, 500);
	};
}
