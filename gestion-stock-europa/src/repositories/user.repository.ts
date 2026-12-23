import { eq } from "drizzle-orm";
import { users } from "../db/schema.ts";
import type { Database, User } from "../types.ts";

export class UserRepository {
	readonly #db: Database;

	constructor(db: Database) {
		this.#db = db;
	}

	async findByEmail(email: string): Promise<User | undefined> {
		return await this.#db.select().from(users).where(eq(users.email, email)).get();
	}

	async findById(id: number): Promise<User | undefined> {
		return await this.#db.select().from(users).where(eq(users.id, id)).get();
	}
}
