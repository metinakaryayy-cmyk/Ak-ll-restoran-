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
  .inputValidator((d: { table_no: string; call_type: string }) => d)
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
  .inputValidator((d: { table_no: string; rating: number; comment: string }) => d)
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
  .inputValidator((d: { email: string; password: string }) => d)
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
  export const getAdminData = createServerFn({ method: 'GET' }).handler(async () => {
  const db = getSupabaseAdmin()
  const [settings, tables, categories, products, calls, feedbacks] = await Promise.all([
    db.from('qr_settings').select('*').eq('id', 1).single(),
    db.from('qr_tables').select('*').order('table_no'),
    db.from('qr_categories').select('*').order('sort_order'),
    db.from('qr_products').select('*').order('name'),
    db.from('qr_calls').select('*').eq('status', 'bekliyor').order('created_at', { ascending: false }),
    db.from('qr_feedbacks').select('*').order('created_at', { ascending: false }).limit(30),
  ])

  return {
    settings: settings.data,
    tables: tables.data ?? [],
    categories: categories.data ?? [],
    products: products.data ?? [],
    calls: calls.data ?? [],
    feedbacks: feedbacks.data ?? [],
  }
})

export const updateSettings = createServerFn({ method: 'POST' })
  .inputValidator((d: {
    restaurant_name: string
    wifi_name: string
    wifi_pass: string
    google_review_url: string
    spin_reward: string
  }) => d)
  .handler(async ({ data }) => {
    const db = getSupabaseAdmin()
    await db.from('qr_settings').update(data).eq('id', 1)
    return { ok: true }
  })

export const addCategory = createServerFn({ method: 'POST' })
  .inputValidator((d: { name: string }) => d)
  .handler(async ({ data }) => {
    const db = getSupabaseAdmin()
    await db.from('qr_categories').insert({ name: data.name })
    return { ok: true }
  })

export const addProduct = createServerFn({ method: 'POST' })
  .inputValidator((d: { category_id: string; name: string; description: string; price_kurus: number }) => d)
  .handler(async ({ data }) => {
    const db = getSupabaseAdmin()
    await db.from('qr_products').insert({
      category_id: data.category_id,
      name: data.name,
      description: data.description,
      price_kurus: Math.round(data.price_kurus),
    })
    return { ok: true }
  })

export const deleteProduct = createServerFn({ method: 'POST' })
  .inputValidator((d: { id: string }) => d)
  .handler(async ({ data }) => {
    const db = getSupabaseAdmin()
    await db.from('qr_products').delete().eq('id', data.id)
    return { ok: true }
  })

export const addTable = createServerFn({ method: 'POST' })
  .inputValidator((d: { table_no: string }) => d)
  .handler(async ({ data }) => {
    const db = getSupabaseAdmin()
    await db.from('qr_tables').insert({ table_no: data.table_no })
    return { ok: true }
  })

export const resolveCall = createServerFn({ method: 'POST' })
  .inputValidator((d: { id: string }) => d)
  .handler(async ({ data }) => {
    const db = getSupabaseAdmin()
    await db.from('qr_calls').update({ status: 'tamamlandi' }).eq('id', data.id)
    return { ok: true }
  })
