import { env } from "cloudflare:workers"
import { Hono } from "hono"
import { createFactory, Factory } from "hono/factory"
import type { Bindings } from "hono/types"
import XLSX from "xlsx"

const app = new Hono<{ Bindings: Env }>()

const factory = createFactory()

const middleware = factory.defineMiddleware(async (c, next) => {
  console.log("metodo: ", c.req.method)
  console.log("url: ", c.req.url)
  console.log("-----Antes del middleware------")
  await next()
  console.log("-----Despues del middleware------")
})

app.use(middleware)

app.post("/excell", async (c) => {
  // leer from data
  const { archivo } = await c.req.parseBody()
  // revisar que exista
  if (!archivo || typeof archivo === "string") {
    return c.json({ error: "Falta el archivo" }, 400)
  }
  // file -> buffer
  const contenido = await archivo.arrayBuffer()
  // leer libro
  const libro = XLSX.read(contenido)
  // obtener hoja
  const nombreHoja = libro.SheetNames[0]
  const hoja = libro.Sheets[nombreHoja]
  // convertir a json
  const dataJson = XLSX.utils.sheet_to_json(hoja)
  return c.json(dataJson)
})

app.get("/", async (c) => {
  console.log("--- Durante la peticion ---")
  return c.json({ jwt: c.env.JWT_SECRET, mensaje: c.env.WORLD })
})

export default app
