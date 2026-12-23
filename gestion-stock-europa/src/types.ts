import type { z } from "zod";
import type { createDb } from "./db/client.ts";
import type { refreshTokens, users } from "./db/schema.ts";
import type { accessTokenSchema } from "./schemas.ts";

// Base de datos
export type Database = ReturnType<typeof createDb>;
export type User = typeof users.$inferSelect;
export type RefreshToken = typeof refreshTokens.$inferSelect;
export type NewRefreshToken = typeof refreshTokens.$inferInsert;

// Autenticación
export type PublicUser = Pick<User, "id" | "email" | "name" | "role">;

export type AccessTokenPayload = {
	userId: number;
	role: z.infer<typeof accessTokenSchema>["role"];
};

export type Session = {
	accessToken: string;
	expiresIn: number;
	refreshToken: string;
	user: PublicUser;
};

export interface Hasher {
	/** Devuelve el hash listo para guardar. */
	hash(value: string): Promise<string>;
	/** Devuelve false si no coincide o si el hash es de otra implementación. */
	compare(value: string, hash: string): Promise<boolean>;
}

// Hono
export type AppEnv = {
	Bindings: Env;
	Variables: { auth: AccessTokenPayload };
};
