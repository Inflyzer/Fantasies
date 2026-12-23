import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL = 'https://tatnet.cloud';
export const SUPABASE_ANON_KEY = 'sb_publishable_kRlUbdluABuDaOXQFxctNwoYhnU1';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
