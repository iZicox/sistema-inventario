import { sign, verify } from "hono/jwt"
import { toHex } from "../lib/hex.ts"
import { accessTokenSchema } from "../schemas.ts"
import type { AccessTokenPayload } from "../types.ts"

export const ACCESS_TOKEN_SECONDS = 15 * 60
// jwt token, firma, verifica y crear
export class TokenService {
  readonly #jwtSecret: string

  constructor(jwtSecret: string) {
    this.#jwtSecret = jwtSecret
  }

  async signAccessToken({ userId, role }: AccessTokenPayload): Promise<string> {
    const issuedAt = Math.floor(Date.now() / 1000)
    return await sign(
      {
        sub: String(userId),
        role,
        iat: issuedAt,
        exp: issuedAt + ACCESS_TOKEN_SECONDS,
      },
      this.#jwtSecret,
      "HS256",
    )
  }

  async verifyAccessToken(token: string): Promise<AccessTokenPayload | null> {
    try {
      const { sub, role } = accessTokenSchema.parse(
        await verify(token, this.#jwtSecret, "HS256"),
      )
      return { userId: sub, role }
    } catch {
      return null
    }
  }

  createRefreshToken(): { id: string; secret: string } {
    return {
      id: crypto.randomUUID(),
      secret: toHex(crypto.getRandomValues(new Uint8Array(32))),
    }
  }
}
