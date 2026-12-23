import { sql } from "drizzle-orm"
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core"

export const productos = sqliteTable("productos", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  sku: text("sku").notNull().unique(),
  nombre: text("nombre").notNull(),
  stock: integer("stock").notNull().default(0),
  creadoEn: text("creado_en")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
})
