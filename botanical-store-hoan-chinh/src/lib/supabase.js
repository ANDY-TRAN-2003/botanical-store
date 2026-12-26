import { createClient } from '@supabase/supabase-js'
const url = import.meta.env.VITE_SUPABASE_URL, key = import.meta.env.VITE_SUPABASE_ANON_KEY
export const live = Boolean(url && key)
export const db = live ? createClient(url, key) : null
export async function run(query) { const { data, error } = await query; if (error) throw new Error(error.message); return data }
// Nhắc Edge Function gửi email đang chờ; lỗi ở đây không làm hỏng đơn hàng
export const flushEmails = () => db.functions.invoke('send-email').catch(() => {})
