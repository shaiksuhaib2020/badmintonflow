import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'

const url = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL)
const ref = /^([a-z]{20})\.supabase\.co$/.exec(url.hostname)?.[1]
if (!ref || url.protocol !== 'https:') throw new Error('Expected a hosted Supabase project URL')

const args = ['gen', 'types', '--lang', 'typescript', '--schema', 'public', '--project-id', ref]
const windows = process.platform === 'win32'
const types = execFileSync(windows ? 'cmd.exe' : 'supabase',
  windows ? ['/d', '/c', 'supabase', ...args] : args,
  { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] })
if (!types.includes('export type Database =')) throw new Error('Missing generated Database type')
writeFileSync(new URL('../src/lib/supabase/database.types.ts', import.meta.url), types)
