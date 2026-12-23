import { env } from "cloudflare:workers"
import XLSX from "xlsx"
import { AuthController } from "./controllers/auth.controller.ts"
import { createDb } from "./db/client.ts"
import { factory } from "./factory.ts"
import { passwordHasher } from "./hashers/password-hasher.ts"
import { refreshTokenHasher } from "./hashers/refresh-token-hasher.ts"
import { AuthMiddleware } from "./middlewares/auth.middleware.ts"
import { ErrorMiddleware } from "./middlewares/error.middleware.ts"
import { RefreshTokenRepository } from "./repositories/refresh-token.repository.ts"
import { UserRepository } from "./repositories/user.repository.ts"
import { AuthRoutes } from "./routes/auth.routes.ts"
import { AuthService } from "./services/auth.service.ts"
import { TokenService } from "./services/token.service.ts"

// Inyección de dependencias: repositorios -> servicios -> controladores -> rutas
const db = createDb(env.DB)
const userRepository = new UserRepository(db)
const refreshTokenRepository = new RefreshTokenRepository(db)

const tokenService = new TokenService(env.JWT_SECRET)
const authService = new AuthService(
  userRepository,
  refreshTokenRepository,
  passwordHasher,
  refreshTokenHasher,
  tokenService,
)

const errorMiddleware = new ErrorMiddleware()
const authMiddleware = new AuthMiddleware(tokenService)
const authController = new AuthController(authService)
const authRoutes = new AuthRoutes(authController, authMiddleware)

const api = factory.createApp()
api.route("/auth", authRoutes.router)

const app = factory.createApp()
app.onError(errorMiddleware.handleError)
app.notFound(errorMiddleware.handleNotFound)

const middleware = factory.defineMiddleware(async (c, next) => {
  console.log("metodo: ", c.req.method)
  console.log("url: ", c.req.url)
  console.log("-----Antes del middleware------")
  await next()
  console.log("-----Despues del middleware------")
})

app.use(middleware)

app.route("/api", api)

app.post("/excell", async (c) => {
  // leer from data
  const { file } = await c.req.parseBody()
  // revisar que exista
  if (!file || typeof file === "string") {
    return c.json({ error: "Falta el archivo" }, 400)
  }
  // file -> buffer
  const content = await file.arrayBuffer()
  // leer libro
  const workbook = XLSX.read(content)
  // obtener hoja
  const sheetName = workbook.SheetNames[0]
  const sheet = workbook.Sheets[sheetName]
  // convertir a json
  const rows = XLSX.utils.sheet_to_json(sheet)
  return c.json(rows)
})

app.get("/", async (c) => {
  console.log("--- Durante la peticion ---")
  return c.json({ message: c.env.WORLD })
})

export default app
