import { env } from "cloudflare:workers"
import { Hono } from "hono"
import type { Bindings } from "hono/types"

const app = new Hono<Bindings>()

export default {
  fetch(): Response {
    return new Response(`Hello ${env.WORLD}!`)
  },
} satisfies ExportedHandler
