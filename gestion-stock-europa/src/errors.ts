import { HTTPException } from "hono/http-exception";

export class BadRequestError extends HTTPException {
	constructor(message = "Petición no válida") {
		super(400, { message });
	}
}

export class UnauthorizedError extends HTTPException {
	constructor(message = "No autenticado") {
		super(401, { message });
	}
}

export class ForbiddenError extends HTTPException {
	constructor(message = "No tienes permiso para esta acción") {
		super(403, { message });
	}
}

export class NotFoundError extends HTTPException {
	constructor(message = "Recurso no encontrado") {
		super(404, { message });
	}
}

export class ConflictError extends HTTPException {
	constructor(message = "El recurso ya existe") {
		super(409, { message });
	}
}
