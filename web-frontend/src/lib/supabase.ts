import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://kticnlefmgrmlhahoagb.supabase.co'
const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt0aWNubGVmbWdybWxoYWhvYWdiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY3NTUzMzMsImV4cCI6MjA5MjMzMTMzM30.Up10JpyrIzaj28Sz_yqAcDloddRUfWbJ-f6Qm447etQ'

let client: SupabaseClient | null = null

function getRequiredEnv(name: 'VITE_SUPABASE_URL' | 'VITE_SUPABASE_ANON_KEY') {
  const value =
    import.meta.env[name] ??
    (name === 'VITE_SUPABASE_URL' ? SUPABASE_URL : SUPABASE_ANON_KEY)
  if (!value) {
    throw new Error(`${name} 未配置`)
  }
  return value
}

export function getSupabaseClient() {
  if (client) {
    return client
  }

  client = createClient(
    getRequiredEnv('VITE_SUPABASE_URL'),
    getRequiredEnv('VITE_SUPABASE_ANON_KEY'),
  )

  return client
}
