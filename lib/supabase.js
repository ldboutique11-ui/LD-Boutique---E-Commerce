import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://nqlubxvvqhkgoglmismo.supabase.co';
// Public (publishable) key – safe to ship to the browser. All writes are protected by RPC token checks.
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_Vlon2qcfe3dSzdN0Q0RoVA_43HKk5qZ';

export const supabase = createClient(url, key, { auth: { persistSession: false } });

export async function rpc(fn, args = {}) {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw new Error(error.message || 'Something went wrong');
  return data;
}
