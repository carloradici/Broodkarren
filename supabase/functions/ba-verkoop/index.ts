import { createClient } from 'npm:@supabase/supabase-js@2';
import { start } from '../_shared/ba-verkoop-export.js';
start((u, k, o = {}) => createClient(u, k, { ...o, db: { schema: 'ba' } }), Deno.env.get('VERKOOP_SLEUTEL'), Deno.env.get('BROOD_WINKEL'));
