import 'dotenv/config'
import { config as loadEnv } from 'dotenv'
import { defineConfig } from 'prisma/config'

// `neon env pull` writes to .env.local when there is no .env file.
loadEnv({ path: '.env.local' })

// Migrations must use Neon's DIRECT (unpooled) connection, not the pooler.
const migrationUrl = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL
if (!migrationUrl) {
  throw new Error('Set DATABASE_URL (and DATABASE_URL_UNPOOLED) — run `neon env pull`.')
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: migrationUrl,
  },
})
