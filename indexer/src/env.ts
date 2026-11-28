import { existsSync } from 'node:fs'

// Ponder loaded `.env.local` automatically; keep that behavior
for (const file of ['.env.local', '.env']) {
  if (existsSync(file)) process.loadEnvFile(file)
}
