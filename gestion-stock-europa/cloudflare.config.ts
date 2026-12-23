import { bindings, defineConfig } from "cf/config"
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" }

export default defineConfig({
  worker: {
    name: "stock-europa",
    compatibilityDate: "2026-12-17",
    entrypoint,
    observability: {
      enabled: true,
      logs: { enabled: true },
      traces: { enabled: true, headSamplingRate: 0.05 },
      issues: { enabled: true },
    },
    env: {
      WORLD: bindings.text("World"),
      JWT_SECRET: bindings.secret(),
      DB: bindings.d1({
        name: "stock-europa-db",
        id: "00000000-0000-4000-8000-000000000001",
      }),
    },
  },
})
