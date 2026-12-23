import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { now } from "./dates.ts";

export const products = sqliteTable("products", {
	// Excel: "Article Name"
	name: text("name").primaryKey().notNull(),
	// Excel: "Model"
	model: text("model").notNull(),
	// Excel: "Available Quantity (PCS)"
	quantity: integer("quantity").notNull().default(0),
	// Id del producto en el software contable. Null hasta que se asigne
	internalSku: text("internal_sku").unique(),
	// Última vez que el producto vino en un Excel
	updatedAt: integer("updated_at").notNull().default(now),
});

export const users = sqliteTable("users", {
	// Va en el campo "sub" del JWT
	id: integer("id").primaryKey({ autoIncrement: true }),
	// Guardar siempre en minúsculas
	email: text("email").notNull().unique(),
	name: text("name").notNull(),
	// Nunca la contraseña en claro
	passwordHash: text("password_hash").notNull(),
	role: text("role", { enum: ["admin", "manufacturer", "viewer"] })
		.notNull()
		.default("viewer"),
	// Permite bloquear el acceso sin borrar el usuario
	isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
	createdAt: integer("created_at").notNull().default(now),
});

export const refreshTokens = sqliteTable("refresh_tokens", {
	// La cookie lleva "id.secreto": el id localiza la fila
	id: text("id").primaryKey().notNull(),
	// Hash del secreto: el valor original solo está en la cookie
	tokenHash: text("token_hash").notNull(),
	userId: integer("user_id")
		.notNull()
		.references(() => users.id, { onDelete: "cascade" }),
	expiresAt: integer("expires_at").notNull(),
	createdAt: integer("created_at").notNull().default(now),
});
