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
      
