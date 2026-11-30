import { createClient } from 'npm:@supabase/supabase-js@2';
import { start } from '../_shared/rvm.js';
start(createClient);
