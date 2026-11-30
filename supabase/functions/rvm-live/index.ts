import { createClient } from 'npm:@supabase/supabase-js@2';
import { start } from '../_shared/rvm-live.js';
start(createClient);
