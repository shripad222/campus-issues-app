import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://xmjvgponsfkjyzocwwkb.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_e7QS0hjPYv6CaCPl1SMM0w_DrHm-oht';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
