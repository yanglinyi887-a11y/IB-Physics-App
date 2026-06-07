import { createClient } from "@supabase/supabase-js"

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "https://grmizjytlnperyqdnrdy.supabase.co"
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || "sb_publishable_Qpt2Ji71vLtrXbJlDf_GKA_hgSDT-tD"

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
