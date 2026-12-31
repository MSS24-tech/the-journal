import { createClient } from '@supabase/supabase-js'
import type { Post, SiteMessage, SiteSettings } from './types'

const url = import.meta.env.VITE_SUPABASE_URL
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY

export const backendConfigurationError = Boolean(url) !== Boolean(publishableKey)
export const backendEnabled = Boolean(url && publishableKey)
export const supabase = url && publishableKey ? createClient(url, publishableKey) : null

export async function fetchSiteContent(): Promise<{ posts: Post[]; settings: SiteSettings } | null> {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { data, error } = await supabase.from('site_content').select('posts, settings').eq('id', 1).maybeSingle()
  if (error) throw error
  return data ? { posts: data.posts as Post[], settings: data.settings as SiteSettings } : null
}

export async function saveSiteContent(posts: Post[], settings: SiteSettings) {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { error } = await supabase.from('site_content').upsert({ id: 1, posts, settings, updated_at: new Date().toISOString() })
  if (error) throw error
}

export async function fetchMessages(): Promise<SiteMessage[]> {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { data, error } = await supabase.from('contact_messages').select('id, name, email, message, created_at, read').order('created_at', { ascending: false })
  if (error) throw error
  return data.map(message => ({ id: message.id, name: message.name, email: message.email, message: message.message, date: message.created_at, read: message.read }))
}

export async function submitMessage(message: Omit<SiteMessage, 'id' | 'read'>) {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { error } = await supabase.from('contact_messages').insert({
    name: message.name,
    email: message.email,
    message: message.message
  })
  if (error) throw error
}

export async function updateMessageRead(id: string, read: boolean) {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { error } = await supabase.from('contact_messages').update({ read }).eq('id', id)
  if (error) throw error
}

export async function removeMessage(id: string) {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { error } = await supabase.from('contact_messages').delete().eq('id', id)
  if (error) throw error
}

export async function isAdminUser(userId: string): Promise<boolean> {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { data, error } = await supabase.from('admin_users').select('user_id').eq('user_id', userId).maybeSingle()
  if (error) throw error
  return Boolean(data)
}
