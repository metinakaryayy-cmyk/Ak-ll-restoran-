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
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(880, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.5)
    gain.gain.setValueAtTime(0.4, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.5)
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
  const prevCallCount = useRef(0)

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
    const count = data?.calls?.length ?? 0
    if (authed && count > prevCallCount.current) {
      playBellSound()
    }
    prevCallCount.current = count
  }, [data?.calls?.length, authed])

  const refresh = () => qc.invalidateQueries({ queryKey: ['admin-data'] })

  if (!authed) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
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
    <div className="mx-auto max-w-2xl p-4 pb-20 space-y-5">
      <header className="flex items-center justify-between bg-neutral-900 p-4 rounded-2xl border border-neutral-800">
        <div>
          <h1 className="font-bold text-amber-400">{data?.settings?.restaurant_name}</h1>
          <p className="text-xs text-emerald-400">● Canlı Bildirim Zili Aktif</p>
        </div>
        <button
          onClick={playBellSound}
          className="rounded-xl bg-neutral-800 px-3 py-1.5 text-xs font-semibold"
        >
          🔔 Sesi Test Et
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
                  <span className="ml-2 rounded bg-rose-600 px-2 py-0.5 text-xs font-bold uppercase">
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
            <h2 className="text-sm font-bold text-neutral-300">Müşteri Yorumları (Gizli Şikayetler Dahil)</h2>
            {data?.feedbacks?.map((f) => (
              <div key={f.id} className="rounded-xl bg-neutral-900 border border-neutral-800 p-3 text-xs">
                <div className="flex justify-between font-bold text-amber-400">
                  <span>{f.table_no}</span>
                  <span>{'★'.repeat(f.rating)}</span>
                </div>
                <p className="text-neutral-300 mt-1">{f.comment || '(Yorum yazılmadı)'}</p>
              </div>
            ))}
          </div>
        </div>
      )}
      
  const origin = typeof window !== 'undefined' ? window.location.origin : ''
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
      
