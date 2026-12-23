import { eq, lt } from "drizzle-orm";
import { refreshTokens } from "../db/schema.ts";
import type { Database, NewRefreshToken, RefreshToken } from "../types.ts";

export class RefreshTokenRepository {
	readonly #db: Database;

	constructor(db: Database) {
		this.#db = db;
	}

	async create(token: NewRefreshToken): Promise<void> {
		await this.#db.insert(refreshTokens).values(token);
	}

	async findById(id: string): Promise<RefreshToken | undefined> {
		return await this.#db.select().from(refreshTokens).where(eq(refreshTokens.id, id)).get();
	}

	/** Devuelve false si ya no existía: así dos peticiones a la vez no usan el mismo token. */
	async delete(id: string): Promise<boolean> {
		const deleted = await this.#db
			.delete(refreshTokens)
			.where(eq(refreshTokens.id, id))
			.returning({ id: refreshTokens.id });
		return deleted.length > 0;
	}

	async deleteExpired(): Promise<void> {
		await this.#db.delete(refreshTokens).where(lt(refreshTokens.expiresAt, Date.now()));
	}
}
