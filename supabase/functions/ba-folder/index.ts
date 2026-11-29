import { createClient } from 'npm:@supabase/supabase-js@2';
import { start } from '../_shared/ba-folder.js';
start((u, k, o = {}) => createClient(u, k, { ...o, db: { schema: 'ba' } }), Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_ANON_KEY') || 'sb_publishable_bWdFBTPWPSK9nLo3UDZn5w_6uvDQ_eu');
