import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import {
  addCategory,
  addProduct,
  addTable,
  adminLogin,
  deleteProduct,
  getAdminData,
  resolveCall,
  updateSettings,
} from '../server/functions'
import { formatKurusToTL } from '../utils/supabase'

export const Route = createFileRoute('/admin')({
  component: AdminPage,
})

function playBellSound() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const ctx = new AudioCtx()
    ;[880, 660].forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.25)
      gain.gain.setValueAtTime(0.6, ctx.currentTime + i * 0.25)
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + i * 0.25 + 0.5)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(ctx.currentTime + i * 0.25)
      osc.stop(ctx.currentTime + i * 0.25 + 0.5)
    })
  } catch {}
}

function AdminPage() {
  const qc = useQueryClient()
  const [authed, setAuthed] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loginError, setLoginError] = useState('')
  const [tab, setTab] = useState<'calls' | 'menu' | 'qr' | 'settings'>('calls')

  const [catName, setCatName] = useState('')
  const [prodName, setProdName] = useState('')
  const [prodDesc, setProdDesc] = useState('')
  const [prodPriceTL, setProdPriceTL] = useState('')
  const [prodCatId, setProdCatId] = useState('')
  const [newTableNo, setNewTableNo] = useState('')

  const prevCallCount = useRef<number | null>(null)
  const prevFeedbackCount = useRef<number | null>(null)

  const loginMut = useMutation({
    mutationFn: () => adminLogin({ data: { email, password } }),
    onSuccess: () => {
      setAuthed(true)
      setLoginError('')
      playBellSound()
    },
    onError: () => setLoginError('E-posta veya şifre hatalı!'),
  })

  const { data } = useQuery({
    queryKey: ['admin-data'],
    queryFn: () => getAdminData(),
    enabled: authed,
    refetchInterval: 4000,
  })

  useEffect(() => {
    if (!authed || !data) return
    const callCount = data.calls?.length ?? 0
    const fbCount = data.feedbacks?.length ?? 0

    if (
      (prevCallCount.current !== null && callCount > prevCallCount.current) ||
      (prevFeedbackCount.current !== null && fbCount > prevFeedbackCount.current)
    ) {
      playBellSound()
    }
    prevCallCount.current = callCount
    prevFeedbackCount.current = fbCount
  }, [data, authed])

  const refresh = () => qc.invalidateQueries({ queryKey: ['admin-data'] })
  const origin = typeof window !== 'undefined' ? window.location.origin : ''

  if (!authed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutral-950 p-4 text-neutral-100">
        <div className="w-full max-w-sm rounded-2xl bg-neutral-900 border border-neutral-800 p-6 space-y-4">
          <h1 className="text-xl font-bold text-amber-400 text-center">Yönetici Girişi</h1>
          {loginError && <p className="text-xs text-rose-400 text-center">{loginError}</p>}
          <input
            type="email"
            placeholder="Yönetici E-posta"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl bg-neutral-950 border border-neutral-800 p-3 text-sm"
          />
          <input
            type="password"
            placeholder="Şifre"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl bg-neutral-950 border border-neutral-800 p-3 text-sm"
          />
          <button
            onClick={() => loginMut.mutate()}
            className="w-full rounded-xl bg-amber-500 py-3 font-bold text-black"
          >
            Giriş Yap
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto min-h-screen max-w-2xl bg-neutral-950 p-4 pb-20 space-y-5 text-neutral-100">
      <header className="flex items-center justify-between bg-neutral-900 p-4 rounded-2xl border border-neutral-800">
        <div>
          <h1 className="font-bold text-amber-400">{data?.settings?.restaurant_name || 'İşletme Paneli'}</h1>
          <p className="text-xs text-emerald-400">● Canlı Zil Aktif (Garson, Hesap & Şikayet)</p>
        </div>
        <button
          onClick={playBellSound}
          className="rounded-xl bg-amber-500/20 border border-amber-500/40 px-3 py-1.5 text-xs font-bold text-amber-300"
        >
          🔔 Zili Test Et
        </button>
      </header>

      <div className="grid grid-cols-4 gap-2">
        {[
          ['calls', `Çağrılar (${data?.calls?.length ?? 0})`],
          ['menu', 'Menü'],
          ['qr', 'Masa QR'],
          ['settings', 'Ayar & İkram'],
        ].map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key as typeof tab)}
            className={`rounded-xl py-2.5 text-xs font-bold ${
              tab === key ? 'bg-amber-400 text-black' : 'bg-neutral-900 text-neutral-300'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'calls' && (
        <div className="space-y-4">
          <div className="space-y-2">
            <h2 className="text-sm font-bold text-neutral-300">Bekleyen Masa Çağrıları</h2>
            {data?.calls?.length === 0 && (
              <p className="text-xs text-neutral-500 bg-neutral-900 p-4 rounded-xl">Bekleyen çağrı yok.</p>
            )}
            {data?.calls?.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between rounded-xl bg-rose-950/60 border border-rose-500 p-4"
              >
                <div>
                  <span className="font-extrabold text-white text-base">{c.table_no}</span>
                  <span className="ml-2 rounded bg-rose-600 px-2 py-0.5 text-xs font-bold uppercase text-white">
                    {c.call_type === 'hesap' ? '💳 Hesap İstiyor' : '🔔 Garson Çağırıyor'}
                  </span>
                </div>
                <button
                  onClick={() => resolveCall({ data: { id: c.id } }).then(refresh)}
                  className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-black"
                >
                  Tamamlandı
                </button>
              </div>
            ))}
          </div>

          <div className="space-y-2 pt-4">
            <h2 className="text-sm font-bold text-neutral-300">Gelen Memnuniyetsizlik & Şikayetler</h2>
            {data?.feedbacks?.map((f) => (
              <div
                key={f.id}
                className={`rounded-xl border p-3.5 text-xs ${
                  f.rating <= 3
                    ? 'bg-rose-950/30 border-rose-500/50'
                    : 'bg-neutral-900 border-neutral-800'
                }`}
              >
                <div className="flex justify-between font-bold text-amber-400">
                  <span>{f.table_no}</span>
                  <span>{'★'.repeat(f.rating)}</span>
                </div>
                <p className="text-neutral-200 mt-1.5 text-sm">{f.comment || '(Yorum yazılmadı)'}</p>
              </div>
            ))}
          </div>
        </div>
      )}
            {tab === 'menu' && (
        <div className="space-y-5">
          <div className="rounded-2xl bg-neutral-900 p-4 space-y-2">
            <h3 className="text-sm font-bold text-amber-400">Yeni Kategori Ekle</h3>
            <div className="flex gap-2">
              <input
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="Örn: Sıcak İçecekler"
                className="flex-1 rounded-xl bg-neutral-950 border border-neutral-800 p-2.5 text-sm"
              />
              <button
                onClick={() => {
                  if (!catName) return
                  addCategory({ data: { name: catName } }).then(() => {
                    setCatName('')
                    refresh()
                  })
                }}
                className="rounded-xl bg-amber-500 px-4 font-bold text-black text-sm"
              >
                Ekle
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-neutral-900 p-4 space-y-2.5">
            <h3 className="text-sm font-bold text-amber-400">Yeni Ürün Ekle</h3>
            <select
              value={prodCatId}
              onChange={(e) => setProdCatId(e.target.value)}
              className="w-full rounded-xl bg-neutral-950 border border-neutral-800 p-2.5 text-sm"
            >
              <option value="">Kategori Seçin...</option>
              {data?.categories?.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <input
              value={prodName}
              onChange={(e) => setProdName(e.target.value)}
              placeholder="Ürün Adı (Örn: Türk Kahvesi)"
              className="w-full rounded-xl bg-neutral-950 border border-neutral-800 p-2.5 text-sm"
            />
            <input
              value={prodDesc}
              onChange={(e) => setProdDesc(e.target.value)}
              placeholder="Açıklama (İsteğe bağlı)"
              className="w-full rounded-xl bg-neutral-950 border border-neutral-800 p-2.5 text-sm"
            />
            <input
              type="number"
              value={prodPriceTL}
              onChange={(e) => setProdPriceTL(e.target.value)}
              placeholder="Fiyat TL (Örn: 85.50)"
              className="w-full rounded-xl bg-neutral-950 border border-neutral-800 p-2.5 text-sm"
            />
            <button
              onClick={() => {
                if (!prodCatId || !prodName || !prodPriceTL) return
                const price_kurus = Math.round(parseFloat(prodPriceTL) * 100)
                addProduct({
                  data: { category_id: prodCatId, name: prodName, description: prodDesc, price_kurus },
                }).then(() => {
                  setProdName('')
                  setProdDesc('')
                  setProdPriceTL('')
                  refresh()
                })
              }}
              className="w-full rounded-xl bg-emerald-500 py-2.5 font-bold text-black text-sm"
            >
              Ürünü Kaydet
            </button>
          </div>

          <div className="space-y-2">
            {data?.products?.map((p) => (
              <div key={p.id} className="flex items-center justify-between rounded-xl bg-neutral-900 p-3 text-sm">
                <div>
                  <span className="font-bold">{p.name}</span>
                  <span className="ml-2 text-amber-400">{formatKurusToTL(p.price_kurus)}</span>
                </div>
                <button
                  onClick={() => deleteProduct({ data: { id: p.id } }).then(refresh)}
                  className="text-xs text-rose-400 font-bold"
                >
                  Sil
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'qr' && (
        <div className="space-y-4">
          <div className="flex gap-2">
            <input
              value={newTableNo}
              onChange={(e) => setNewTableNo(e.target.value)}
              placeholder="Yeni Masa (Örn: Bahçe 4)"
              className="flex-1 rounded-xl bg-neutral-900 border border-neutral-800 p-2.5 text-sm"
            />
            <button
              onClick={() => {
                if (!newTableNo) return
                addTable({ data: { table_no: newTableNo } }).then(() => {
                  setNewTableNo('')
                  refresh()
                })
              }}
              className="rounded-xl bg-amber-500 px-4 font-bold text-black text-sm"
            >
              Masa Ekle
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {data?.tables?.map((t) => {
              const url = `${origin}/?masa=${encodeURIComponent(t.table_no)}`
              const qrImg = `https://qrserver.com{encodeURIComponent(url)}`
              return (
                <div key={t.id} className="rounded-2xl bg-white p-4 text-center text-black space-y-2">
                  <p className="font-extrabold text-sm">{t.table_no}</p>
                  <img src={qrImg} alt={t.table_no} className="mx-auto h-32 w-32" />
                  <a href={qrImg} target="_blank" rel="noreferrer" className="block text-xs text-blue-600 underline">
                    QR Kodu Aç / İndir
                  </a>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {tab === 'settings' && data?.settings && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const fd = new FormData(e.currentTarget)
            updateSettings({
              data: {
                restaurant_name: String(fd.get('restaurant_name')),
                wifi_name: String(fd.get('wifi_name')),
                wifi_pass: String(fd.get('wifi_pass')),
                google_review_url: String(fd.get('google_review_url')),
                spin_reward: String(fd.get('spin_reward')),
              },
            }).then(() => {
              alert('Ayarlar güncellendi!')
              refresh()
            })
          }}
          className="rounded-2xl bg-neutral-900 p-4 space-y-3 text-sm"
        >
          <label className="block space-y-1">
            <span className="text-xs text-neutral-400">İşletme Adı</span>
            <input name="restaurant_name" defaultValue={data.settings.restaurant_name} className="w-full rounded-xl bg-neutral-950 border border-neutral-800 p-2.5" />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-neutral-400">Wi-Fi Ağ Adı</span>
            <input name="wifi_name" defaultValue={data.settings.wifi_name} className="w-full rounded-xl bg-neutral-950 border border-neutral-800 p-2.5" />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-neutral-400">Wi-Fi Şifresi</span>
            <input name="wifi_pass" defaultValue={data.settings.wifi_pass} className="w-full rounded-xl bg-neutral-950 border border-neutral-800 p-2.5" />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-neutral-400">Salla Kazan İkramı</span>
            <input name="spin_reward" defaultValue={data.settings.spin_reward} className="w-full rounded-xl bg-neutral-950 border border-neutral-800 p-2.5" />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-neutral-400">Google Yorum Linki</span>
            <input name="google_review_url" defaultValue={data.settings.google_review_url} className="w-full rounded-xl bg-neutral-950 border border-neutral-800 p-2.5" />
          </label>
          <button type="submit" className="w-full rounded-xl bg-emerald-500 py-3 font-bold text-black">
            Ayarları Kaydet
          </button>
        </form>
      )}
    </div>
  )
}

