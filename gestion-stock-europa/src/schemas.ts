import { z } from "zod";

export const loginSchema = z.object({
	email: z.string().trim().toLowerCase().pipe(z.email()),
	password: z.string().min(1).max(128),
});

export const accessTokenSchema = z.object({
	sub: z.coerce.number().int().positive(),
	role: z.enum(["admin", "manufacturer", "viewer"]),
});
