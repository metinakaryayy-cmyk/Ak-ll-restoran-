import { createServerFn } from '@tanstack/react-start'
import { getSupabaseAdmin } from '../utils/supabase'

export const getStoreData = createServerFn({ method: 'GET' }).handler(async () => {
  const db = getSupabaseAdmin()
  const [settings, tables, categories, products] = await Promise.all([
    db.from('qr_settings').select('*').eq('id', 1).single(),
    db.from('qr_tables').select('*').order('table_no'),
    db.from('qr_categories').select('*').order('sort_order'),
    db.from('qr_products').select('*').eq('is_available', true),
  ])

  return {
    settings: settings.data,
    tables: tables.data ?? [],
    categories: categories.data ?? [],
    products: products.data ?? [],
  }
})

export const createTableCall = createServerFn({ method: 'POST' })
  .validator((d: { table_no: string; call_type: string }) => d)
  .handler(async ({ data }) => {
    const db = getSupabaseAdmin()
    const { error } = await db.from('qr_calls').insert({
      table_no: data.table_no,
      call_type: data.call_type,
      status: 'bekliyor',
    })
    if (error) throw new Error(error.message)
    return { ok: true }
  })

export const submitCustomerFeedback = createServerFn({ method: 'POST' })
  .validator((d: { table_no: string; rating: number; comment: string }) => d)
  .handler(async ({ data }) => {
    const db = getSupabaseAdmin()
    await db.from('qr_feedbacks').insert({
      table_no: data.table_no,
      rating: data.rating,
      comment: data.comment,
    })
    return { ok: true }
  })

export const adminLogin = createServerFn({ method: 'POST' })
  .validator((d: { email: string; password: string }) => d)
  .handler(async ({ data }) => {
    const db = getSupabaseAdmin()
    const { data: settings } = await db
      .from('qr_settings')
      .select('admin_email, admin_password')
      .eq('id', 1)
      .single()

    if (
      settings &&
      settings.admin_email === data.email.trim() &&
      settings.admin_password === data.password
    ) {
      return { ok: true }
    }
    throw new Error('E-posta veya şifre hatalı')
  })
