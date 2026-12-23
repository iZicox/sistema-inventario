import { UnauthorizedError } from "../errors.ts"
import type { RefreshTokenRepository } from "../repositories/refresh-token.repository.ts"
import type { UserRepository } from "../repositories/user.repository.ts"
import type {
  Hasher,
  PublicUser,
  RefreshToken,
  Session,
  User,
} from "../types.ts"
import type { TokenService } from "./token.service.ts"
import { ACCESS_TOKEN_SECONDS } from "./token.service.ts"

export const REFRESH_TOKEN_SECONDS = 7 * 24 * 60 * 60

function toPublicUser({ id, email, name, role }: User): PublicUser {
  return { id, email, name, role }
}

export class AuthService {
  readonly #userRepository: UserRepository
  readonly #refreshTokenRepository: RefreshTokenRepository
  readonly #passwordHasher: Hasher
  readonly #refreshTokenHasher: Hasher
  readonly #tokenService: TokenService

  constructor(
    userRepository: UserRepository,
    refreshTokenRepository: RefreshTokenRepository,
    passwordHasher: Hasher,
    refreshTokenHasher: Hasher,
    tokenService: TokenService,
  ) {
    this.#userRepository = userRepository
    this.#refreshTokenRepository = refreshTokenRepository
    this.#passwordHasher = passwordHasher
    this.#refreshTokenHasher = refreshTokenHasher
    this.#tokenService = tokenService
  }

  /** Mismo error para email, contraseña o usuario bloqueado: no revela cuál falla. */
  async login(email: string, password: string): Promise<Session> {
    const user = await this.#userRepository.findByEmail(email)
    if (!user) {
      // Mismo trabajo que con un usuario real: el tiempo no revela si el email existe.
      /*
      Si un atacante envia dos solicitudes y ve que una peticion tarda muy poco y otra mucho porque el hash() consume muchos recursos
      Puede deducir que un email existe y el otro no asi que en el caso que no exista hacemos hash() de un valor X para que el
      Atacante no pueda notar la diferencia
      */
      await this.#passwordHasher.hash("usuario inexistente")
      throw new UnauthorizedError("Email o contraseña incorrectos")
    }
    // verificar que el hash guardado coincida con la contraseña enviada
    const isValid = await this.#passwordHasher.compare(
      password,
      user.passwordHash,
    )
    // verificar si la contraseña es valida y si el usuario esta activo
    if (!isValid || !user.isActive) {
      throw new UnauthorizedError("Email o contraseña incorrectos")
    }
    // eliminamos resfresh token expirados si es el caso de la base de datos
    await this.#refreshTokenRepository.deleteExpired()

    return await this.#createSession(user)
  }

  /** Cambia el refresh token por una sesión nueva. El token usado deja de valer. */
  async refresh(refreshToken: string): Promise<Session> {
    // busca en la base de datos el refresh token
    const stored = await this.#findRefreshToken(refreshToken)
    if (!stored || !(await this.#refreshTokenRepository.delete(stored.id))) {
      throw new UnauthorizedError("Sesión no válida o caducada")
    }
    const user = await this.#userRepository.findById(stored.userId)
    if (!user?.isActive) {
      throw new UnauthorizedError("Sesión no válida o caducada")
    }
    return await this.#createSession(user)
  }

  async logout(refreshToken: string): Promise<void> {
    const stored = await this.#findRefreshToken(refreshToken)
    if (stored) {
      await this.#refreshTokenRepository.delete(stored.id)
    }
  }

  async getUser(id: number): Promise<PublicUser> {
    const user = await this.#userRepository.findById(id)
    if (!user?.isActive) {
      throw new UnauthorizedError("Usuario no disponible")
    }
    return toPublicUser(user)
  }

  /** Busca por el id y compara el secreto con el hash guardado. */
  async #findRefreshToken(
    refreshToken: string,
  ): Promise<RefreshToken | undefined> {
    const [id, secret] = refreshToken.split(".")
    if (!id || !secret) {
      return undefined
    }
    const stored = await this.#refreshTokenRepository.findById(id)
    if (!stored || stored.expiresAt <= Date.now()) {
      return undefined
    }
    const isValid = await this.#refreshTokenHasher.compare(
      secret,
      stored.tokenHash,
    )
    return isValid ? stored : undefined
  }

  // funcion privada de helper para el login
  async #createSession(user: User): Promise<Session> {
    const { id, secret } = this.#tokenService.createRefreshToken()
    await this.#refreshTokenRepository.create({
      id,
      tokenHash: await this.#refreshTokenHasher.hash(secret),
      userId: user.id,
      expiresAt: Date.now() + REFRESH_TOKEN_SECONDS * 1000,
    })
    return {
      accessToken: await this.#tokenService.signAccessToken({
        userId: user.id,
        role: user.role,
      }),
      expiresIn: ACCESS_TOKEN_SECONDS,
      refreshToken: `${id}.${secret}`,
      user: toPublicUser(user),
    }
  }
}
