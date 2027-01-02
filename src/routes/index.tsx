import { useMutation, useQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { FunSection } from '../components/FunSection'
import {
  createTableCall,
  getStoreData,
  submitCustomerFeedback,
} from '../server/functions'
import { LANGUAGES, LangCode, T } from '../utils/i18n'
import { formatKurusToTL } from '../utils/supabase'

export const Route = createFileRoute('/')({
  validateSearch: (search: Record<string, unknown>) => ({
    masa: (search.masa as string) || 'Masa 1',
  }),
  component: CustomerMenuPage,
})

function CustomerMenuPage() {
  const { masa } = Route.useSearch()
  const [lang, setLang] = useState<LangCode>('tr')
  const [activeTab, setActiveTab] = useState<'menu' | 'fun' | 'rate' | 'actions'>('menu')
  const [activeCat, setActiveCat] = useState<string>('all')

  const [coupon, setCoupon] = useState<{ reward: string; code: string; expiresAt: number } | null>(null)
  const [secondsLeft, setSecondsLeft] = useState<number>(0)

  const [selectedStar, setSelectedStar] = useState<number | null>(null)
  const [comment, setComment] = useState('')
  const [reviewSent, setReviewSent] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const t = T[lang]
  const currentLangObj = LANGUAGES.find((l) => l.code === lang)

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['store-data'],
    queryFn: () => getStoreData(),
    retry: false,
  })

  useEffect(() => {
    if (!coupon) return
    const timer = setInterval(() => {
      const diff = Math.max(0, Math.floor((coupon.expiresAt - Date.now()) / 1000))
      setSecondsLeft(diff)
      if (diff === 0) setCoupon(null)
    }, 1000)
    return () => clearInterval(timer)
  }, [coupon])

  const notify = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 3500)
  }

  const callMutation = useMutation({
    mutationFn: (type: string) =>
      createTableCall({ data: { table_no: masa, call_type: type } }),
    onSuccess: (_, type) =>
      notify(type === 'garson' ? t.waiterSent : t.billSent),
  })

  const feedbackMutation = useMutation({
    mutationFn: () =>
      submitCustomerFeedback({
        data: { table_no: masa, rating: selectedStar || 1, comment },
      }),
    onSuccess: () => {
      setReviewSent(true)
      setComment('')
    },
  })

  const handleWinCoupon = (reward: string) => {
    const code = `${masa.replace(/\s+/g, '').toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`
    setCoupon({ reward, code, expiresAt: Date.now() + 15 * 60 * 1000 })
    setSecondsLeft(15 * 60)
  }

  const handleStarClick = (star: number) => {
    setSelectedStar(star)
    setReviewSent(false)
    if (star >= 4) {
      const gUrl = data?.settings?.google_review_url
      if (gUrl) {
        window.open(gUrl, '_blank')
      } else {
        notify('Google yorum linki işletme panelinden henüz tanımlanmamış.')
      }
    }
  }

  if (isError) {
    return (
      <div className="flex h-screen flex-col items-center justify-center p-6 text-center text-rose-400">
        <p className="text-lg font-bold">Bağlantı Hatası</p>
        <p className="mt-2 text-xs text-neutral-300">{(error as Error)?.message}</p>
      </div>
    )
  }

  if (isLoading || !data) {
    return (
      <div className="flex h-screen items-center justify-center text-amber-400 font-semibold">
        Menü yükleniyor...
      </div>
    )
  }

  const { settings, categories, products } = data
  const filteredProducts =
    activeCat === 'all' ? products : products.filter((p) => p.category_id === activeCat)

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60)
    const s = sec % 60
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }

  return (
    <div dir={currentLangObj?.dir || 'ltr'} className="mx-auto min-h-screen max-w-md bg-neutral-950 text-neutral-100 pb-28">
      {toast && (
        <div className="fixed top-4 left-1/2 z-50 -translate-x-1/2 rounded-full bg-emerald-500 px-5 py-2.5 text-sm font-bold text-black shadow-xl">
          {toast}
        </div>
      )}

      <header className="sticky top-0 z-30 bg-neutral-950/90 backdrop-blur-md border-b border-neutral-800/80 px-4 pt-4 pb-3">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-extrabold text-amber-400">
              {settings?.restaurant_name || 'Akıllı Restoran'}
            </h1>
            <p className="text-xs text-neutral-400">{t.welcome}</p>
          </div>
          <span className="rounded-xl bg-amber-500/15 border border-amber-500/40 px-3 py-1.5 text-xs font-extrabold text-amber-300">
            {masa}
          </span>
        </div>

        <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
          {LANGUAGES.map((item) => (
            <button
              key={item.code}
              onClick={() => setLang(item.code)}
              className={`flex items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                lang === item.code ? 'bg-amber-400 text-black' : 'bg-neutral-900 text-neutral-300 border border-neutral-800'
              }`}
            >
              <span>{item.flag}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </header>

      {coupon && (
        <div className="mx-4 mt-4 rounded-2xl bg-gradient-to-br from-amber-500/20 via-purple-900/30 to-neutral-900 border border-amber-400/50 p-4 shadow-lg">
          <div className="flex items-start justify-between">
            <div>
              <span className="inline-block rounded-md bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold text-black">
                🎉 AKTİF KUPON
              </span>
              <h3 className="mt-1 text-lg font-extrabold text-amber-300">{coupon.reward}</h3>
            </div>
            <button onClick={() => setCoupon(null)} className="rounded-lg bg-neutral-800 px-2.5 py-1 text-xs font-bold">
              ✕
            </button>
          </div>
          <div className="mt-3 flex items-center justify-between rounded-xl bg-neutral-950/80 px-3 py-2 border border-neutral-800">
            <div>
              <div className="text-[10px] text-neutral-400">{t.couponCode}</div>
              <div className="font-mono text-sm font-bold text-white">{coupon.code}</div>
            </div>
            <div className="text-right">
              <div className="text-[10px] text-neutral-400">{t.timeLeft}</div>
              <div className="font-mono text-sm font-bold text-emerald-400">{formatTimer(secondsLeft)}</div>
            </div>
          </div>
          <button onClick={() => setCoupon(null)} className="mt-3 w-full rounded-xl bg-neutral-800 py-2 text-xs font-bold text-neutral-200">
            {t.closeOffer}
          </button>
        </div>
      )}
      
