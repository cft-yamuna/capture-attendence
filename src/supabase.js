import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

const supabase = url && anonKey ? createClient(url, anonKey, { auth: { persistSession: false } }) : null;

function getSupabase() {
  if (!supabase) throw new Error('Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.');
  return supabase;
}

// Inserts one RSVP.
export async function saveRsvp({ name, company, attendance }) {
  const { error } = await getSupabase().from('rsvps').insert({ name, company, attending: attendance === 'yes' });
  if (error) {
    console.error('Supabase insert failed', error);
    throw new Error('Could not save your response. Please try again.');
  }
}

export async function listRsvps() {
  const rows = [];
  const pageSize = 1000;
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await getSupabase()
      .from('rsvps')
      .select('id, name, company, attending, created_at')
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(offset, offset + pageSize - 1);
    if (error) throw error;
    rows.push(...data);
    if (data.length < pageSize) return rows;
  }
}
