import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://vtnmmsqlzshqggyajcyi.supabase.co';
const SUPABASE_KEY = 'sb_publishable_bSehvWKRvWFMswmSGE1f5g_C2-HOvuR';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
