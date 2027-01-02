// Müşteri QR Menü Ekranı (Parça 1)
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

  const { data, isLoading } = useQuery({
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
      
