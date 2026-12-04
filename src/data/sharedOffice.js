import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
export const cloudConfigured = Boolean(url || key)
function connect() {
  if (!url || !key?.startsWith('sb_publishable_')) return null
  try { return createClient(url, key) } catch { return null }
}
export const supabase = connect()

export async function readSharedOffice(userId) {
  const { data: access, error: accessError } = await supabase.from('office_members')
    .select('can_edit').eq('user_id', userId).maybeSingle()
  if (accessError) throw new Error('Could not verify office access.')
  if (!access) throw new Error('This account needs an invitation to the shared office.')
  const { data: record, error } = await supabase.from('office_state').select('data, version').eq('id', 1).maybeSingle()
  if (error) throw new Error('Could not load the shared office. Try again.')
  return { canEdit: access.can_edit, record }
}

export async function writeSharedOffice(version, office) {
  const { data, error } = await supabase.rpc('save_office', { expected_version: version, office_data: office })
  if (error) throw new Error(error.code === '42501' ? 'This account no longer has editing access.' : 'Could not save to Supabase. Try again.')
  if (data === null) throw new Error('Another device saved a newer version. Keep a copy of your edits, then reload the office and try again.')
  return data
}
