import { useMutation, useQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import {
  createTableCall,
  getStoreData,
  submitCustomerFeedback,
} from '../server/functions'
import { formatKurusToTL } from '../utils/supabase'

export const Route = createFileRoute('/')({
  validateSearch: (search: Record<string, unknown>) => ({
    masa: (search.masa as string) || 'Masa 1',
  }),
  component: CustomerMenuPage,
})

function CustomerMenuPage() {
  const { masa } = Route.useSearch()
  const [activeCat, setActiveCat] = useState<string>('all')
  const [spinOpen, setSpinOpen] = useState(false)
  const [wonReward, setWonReward] = useState<string | null>(null)
  const [rating, setRating] = useState<number>(5)
  const [comment, setComment] = useState('')
  const [reviewSent, setReviewSent] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['store-data'],
    queryFn: () => getStoreData(),
  })

  const notify = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 3500)
  }

  const callMutation = useMutation({
    mutationFn: (type: string) =>
      createTableCall({ data: { table_no: masa, call_type: type } }),
    onSuccess: (_, type) =>
      notify(
        type === 'garson'
          ? 'Garson çağrınız iletildi!'
          : 'Hesap isteğiniz iletildi!'
      ),
  })

  const feedbackMutation = useMutation({
    mutationFn: () =>
      submitCustomerFeedback({ data: { table_no: masa, rating, comment } }),
    onSuccess: () => {
      setReviewSent(true)
      if (rating >= 4 && data?.settings?.google_review_url) {
        window.open(data.settings.google_review_url, '_blank')
      }
    },
  })

  if (isError) {
    return (
      <div className="flex h-screen flex-col items-center justify-center p-6 text-center text-rose-400">
        <p className="text-lg font-bold">Bağlantı Hatası</p>
        <p className="mt-2 text-xs text-neutral-300">
          {(error as Error)?.message || 'Veritabanına ulaşılamadı.'}
        </p>
      </div>
    )
  }

  if (isLoading || !data) {
    return (
      <div className="flex h-screen items-center justify-center text-amber-400">
        Menü yükleniyor...
      </div>
    )
  }

  const { settings, categories, products } = data
  const filteredProducts =
    activeCat === 'all'
      ? products
      : products.filter((p) => p.category_id === activeCat)

  return (
    <div className="mx-auto max-w-md pb-24">
      {toast && (
        <div className="fixed top-4 left-1/2 z-50 -translate-x-1/2 rounded-full bg-emerald-500 px-5 py-2 text-sm font-bold text-black shadow-lg">
          {toast}
        </div>
      )}

      <header className="bg-neutral-900 p-5 border-b border-neutral-800 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-amber-400">
            {settings?.restaurant_name || 'Akıllı Menü'}
          </h1>
          <p className="text-xs text-neutral-400">Hoş geldiniz</p>
        </div>
        <span className="rounded-xl bg-amber-500/20 border border-amber-500/40 px-3 py-1.5 text-sm font-bold text-amber-300">
          {masa}
        </span>
      </header>

      <div className="grid grid-cols-2 gap-2.5 p-4">
        <button
          onClick={() => callMutation.mutate('garson')}
          className="rounded-2xl bg-amber-500 p-3.5 text-sm font-bold text-black active:scale-95 transition"
        >
          🔔 Garson Çağır
        </button>
        <button
          onClick={() => callMutation.mutate('hesap')}
          className="rounded-2xl bg-rose-600 p-3.5 text-sm font-bold text-white active:scale-95 transition"
        >
          💳 Hesap İste
        </button>
        <button
          onClick={() => {
            navigator.clipboard?.writeText(settings?.wifi_pass || '')
            notify(`Wi-Fi Şifresi Kopyalandı: ${settings?.wifi_pass}`)
          }}
          className="rounded-2xl bg-neutral-900 border border-neutral-800 p-3 text-left"
        >
          <div className="text-xs text-neutral-400">📶 Wi-Fi: {settings?.wifi_name}</div>
          <div className="text-sm font-semibold text-emerald-400 truncate">
            Şifre: {settings?.wifi_pass} (Kopyala)
          </div>
        </button>
        <button
          onClick={() => setSpinOpen(true)}
          className="rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 p-3 text-left"
        >
          <div className="text-xs text-purple-200">🎁 Hediye Zamanı</div>
          <div className="text-sm font-bold text-white">Salla Kazan!</div>
        </button>
      </div>

      {spinOpen && (
        <div className="mx-4 mb-4 rounded-2xl bg-indigo-950 border border-indigo-500 p-4 text-center">
          {!wonReward ? (
            <>
              <p className="text-sm mb-3">Şansını dene, anında ikram kazan!</p>
              <button
                onClick={() => setWonReward(settings?.spin_reward || '1 Çay İkramı')}
                className="rounded-xl bg-amber-400 px-6 py-2.5 font-bold text-black animate-bounce"
              >
                📱 Salla ve Hediyeni Gör
              </button>
            </>
          ) : (
            <div>
              <p className="text-xs text-indigo-300">Tebrikler! Kazandığınız İkram:</p>
              <p className="text-lg font-extrabold text-amber-400 my-1">{wonReward}</p>
              <p className="text-xs text-neutral-300">Bu ekranı garsona göstermeniz yeterlidir.</p>
            </div>
          )}
        </div>
      )}

      <div className="flex gap-2 overflow-x-auto px-4 pb-3">
        <button
          onClick={() => setActiveCat('all')}
          className={`whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-bold ${
            activeCat === 'all' ? 'bg-amber-400 text-black' : 'bg-neutral-900 text-neutral-300'
          }`}
        >
          Tümü
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setActiveCat(cat.id)}
            className={`whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-bold ${
              activeCat === cat.id ? 'bg-amber-400 text-black' : 'bg-neutral-900 text-neutral-300'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      <div className="space-y-2.5 px-4">
        {filteredProducts.length === 0 && (
          <p className="text-center text-sm text-neutral-500 py-8">
            Henüz ürün eklenmemiş.
          </p>
        )}
        {filteredProducts.map((item) => (
          <div
            key={item.id}
            className="flex items-center justify-between rounded-2xl bg-neutral-900/90 border border-neutral-800 p-4"
          >
            <div className="pr-3">
              <h3 className="font-bold text-neutral-100">{item.name}</h3>
              {item.description && (
                <p className="text-xs text-neutral-400 mt-0.5">{item.description}</p>
              )}
            </div>
            <span className="font-extrabold text-amber-400 whitespace-nowrap">
              {formatKurusToTL(item.price_kurus)}
            </span>
          </div>
        ))}
      </div>

      <div className="mx-4 mt-8 rounded-2xl bg-neutral-900 border border-neutral-800 p-5">
        <h2 className="text-base font-bold text-amber-400">⭐ Bizi Değerlendirin</h2>
        <p className="text-xs text-neutral-400 mt-1">
          Deneyiminiz nasıldı? Görüşünüz bizim için çok değerli.
        </p>

        {reviewSent ? (
          <div className="mt-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3 text-sm text-emerald-300">
            {rating >= 4
              ? 'Harika yorumunuz için teşekkürler! Google sayfamıza yönlendirildiniz.'
              : 'Geri bildiriminiz doğrudan işletme yöneticisine iletildi. Teşekkür ederiz.'}
          </div>
        ) : (
          <div className="mt-3 space-y-3">
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  onClick={() => setRating(star)}
                  className={`flex-1 rounded-xl py-2 text-lg font-bold ${
                    rating >= star ? 'bg-amber-400 text-black' : 'bg-neutral-800 text-neutral-500'
                  }`}
                >
                  ★
                </button>
              ))}
            </div>
            {rating >= 4 && (
              <p className="text-xs text-emerald-400">
                ✨ Harika! 5 yıldızlı memnuniyetinizi Google üzerinde paylaşarak bize destek olabilirsiniz.
              </p>
            )}
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Yorumunuzu yazabilirsiniz..."
              rows={2}
              className="w-full rounded-xl bg-neutral-950 border border-neutral-800 p-2.5 text-sm text-white"
            />
            <button
              onClick={() => feedbackMutation.mutate()}
              className="w-full rounded-xl bg-amber-500 py-2.5 text-sm font-bold text-black"
            >
              Değerlendirmeyi Gönder
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
