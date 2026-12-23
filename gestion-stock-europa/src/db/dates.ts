import { sql } from "drizzle-orm";

/** Fecha actual como número: milisegundos desde 1970 en UTC, igual que `Date.now()`. */
export const now = sql<number>`(unixepoch() * 1000)`;
