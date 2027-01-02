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

  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  
