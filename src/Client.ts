import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL = 'https://' + 'd0ff44396ba08f11e29029a2e8d8a5c4' + '.supa.tatnet.cloud';
export const SUPABASE_ANON_KEY = 'sb_publishable_kRlUbdluABuDaOXQFxctNwoYhnU1';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
