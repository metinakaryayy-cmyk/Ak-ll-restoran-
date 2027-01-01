const SUPABASE_URL = "https://supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_kQ9kx4s0IbLqAMV_mqvC4w_L3lybulL";

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let urunler = [];
let ayarlar = { restoran_adi: 'Lezzet Durağı', whatsapp_no: '905550000000', google_yorum_link: 'https://google.com', patron_sifre: '1234', acil_indirim_aktif: false };
let sepet = [];
let aktifKategori = 'Tümü';
let siparisTipi = 'Masa 1';
let upsellSoruldu = false;

async function baslat() {
    const { data: uData } = await db.from('urunler').select('*').order('id');
    if (uData) { urunler = uData; menuyuCiz(); }

    const { data: aData } = await db.from('ayarlar').select('*').eq('id', 1).single();
    if (aData) { ayarlar = aData; ayarlariUygula(); }

    db.channel('canli-sistem')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'urunler' }, async () => {
          const { data } = await db.from('urunler').select('*').order('id');
          if (data) { urunler = data; menuyuCiz(); kokpitUrunCiz(); }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'ayarlar' }, async () => {
          const { data } = await db.from('ayarlar').select('*').eq('id', 1).single();
          if (data) { ayarlar = data; ayarlariUygula(); menuyuCiz(); }
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'bildirimler' }, () => {
          kokpitBildirimleriYukle();
      })
      .subscribe();
}

function ayarlariUygula() {
    document.getElementById('restoran-baslik').innerText = ayarlar.restoran_adi;
    const bar = document.getElementById('acil-indirim-bar');
    if (ayarlar.acil_indirim_aktif) bar.classList.remove('hidden');
    else bar.classList.add('hidden');
}
function menuyuCiz() {
    const liste = document.getElementById('menu-listesi');
    const filtreli = aktifKategori === 'Tümü' ? urunler : urunler.filter(u => u.kategori === aktifKategori);
    liste.innerHTML = filtreli.map(u => {
        const fiyatGoster = ayarlar.acil_indirim_aktif ? Math.round(u.fiyat * 0.8) : u.fiyat;
        return `
        <div class="bg-white rounded-2xl p-3 shadow-sm border border-gray-100 flex gap-3 items-center ${!u.stok ? 'opacity-50' : ''}">
            <img src="${u.resim_url || 'https://unsplash.com'}" class="w-24 h-24 rounded-xl object-cover shrink-0">
            <div class="flex-1 min-w-0">
                <div class="flex items-center gap-1.5">
                    <span class="text-[10px] font-bold bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded">⭐ ${u.puan || '4.9'}</span>
                    <span class="text-[10px] text-gray-400">⏱️ ${u.sure || '20 dk'}</span>
                </div>
                <h3 class="font-extrabold text-sm text-gray-900 mt-1 truncate">${u.ad}</h3>
                <p class="text-[11px] text-gray-500 line-clamp-2 mt-0.5">${u.aciklama || ''}</p>
                <div class="flex justify-between items-center mt-2">
                    <div>
                        ${ayarlar.acil_indirim_aktif ? `<span class="text-[10px] line-through text-gray-400 mr-1">${u.fiyat}₺</span>` : ''}
                        <span class="font-extrabold text-orange-600 text-sm">${fiyatGoster} ₺</span>
                    </div>
                    ${u.stok 
                        ? `<button onclick="sepeteEkle(${u.id})" class="bg-orange-50 hover:bg-orange-600 hover:text-white text-orange-600 font-extrabold text-xs px-3 py-1.5 rounded-xl transition">+ Ekle</button>`
                        : `<span class="bg-red-100 text-red-600 text-[10px] font-extrabold px-2 py-1 rounded-lg">TÜKENDİ</span>`
                    }
                </div>
            </div>
        </div>`;
    }).join('');
}

function kategoriFiltrele(kat, btn) {
    aktifKategori = kat;
    document.querySelectorAll('.kat-btn').forEach(b => b.className = "kat-btn bg-white text-gray-600 border border-gray-200 text-xs font-bold px-4 py-2 rounded-full whitespace-nowrap");
    btn.className = "kat-btn bg-gray-900 text-white text-xs font-bold px-4 py-2 rounded-full whitespace-nowrap";
    menuyuCiz();
}

function sepeteEkle(id) {
    const u = urunler.find(x => x.id === id);
    const fiyat = ayarlar.acil_indirim_aktif ? Math.round(u.fiyat * 0.8) : Number(u.fiyat);
    sepet.push({ ad: u.ad, fiyat });
    sepetGuncelle();
    if (!upsellSoruldu && u.kategori !== 'Tatlı & İçecek') {
        upsellSoruldu = true;
        setTimeout(() => modalAc('upsell-modal'), 350);
    }
}

function upsellOnayla() {
    sepet.push({ ad: "⚡ Kasa Sihirbazı: Sufle + Çay", fiyat: 70 });
    sepetGuncelle();
    modalKapat('upsell-modal');
}

function sepetGuncelle() {
    const bar = document.getElementById('alt-sepet-bar');
    if (sepet.length === 0) return bar.classList.add('hidden');
    bar.classList.remove('hidden');
    const toplam = sepet.reduce((a, b) => a + b.fiyat, 0);
    document.getElementById('sepet-sayi').innerText = sepet.length;
    document.getElementById('sepet-tutar').innerText = toplam + " ₺";
    document.getElementById('modal-toplam').innerText = toplam + " ₺";
}

function sepetAc() {
    const kutu = document.getElementById('sepet-icerik');
    kutu.innerHTML = sepet.length === 0 ? '<p class="text-center text-gray-400 py-6">Sepetiniz boş.</p>' :
        sepet.map((x, i) => `<div class="flex justify-between bg-gray-50 p-2.5 rounded-xl font-bold"><span>${x.ad}</span><div><span class="text-orange-600 mr-2">${x.fiyat} ₺</span><button onclick="sepet.splice(${i},1);sepetGuncelle();sepetAc()" class="text-red-500">✕</button></div></div>`).join('');
    modalAc('sepet-modal');
}

function whatsappGonder() {
    if (!sepet.length) return alert("Sepetiniz boş!");
    const toplam = sepet.reduce((a, b) => a + b.fiyat, 0);
    const detay = sepet.map(x => `• ${x.ad} (${x.fiyat} ₺)`).join('%0A');
    const mesaj = `🔥 *YENİ SİPARİŞ (${siparisTipi})*%0A%0A${detay}%0A%0A💰 *Toplam:* ${toplam} ₺`;
    window.open(`https://wa.me{ayarlar.whatsapp_no}?text=${mesaj}`, '_blank');
}

function yildizSec(puan) {
    if (puan >= 4) {
        alert("🎉 Harika! 5 Yıldız desteğiniz için teşekkürler, Google Haritalar sayfamıza yönlendiriliyorsunuz.");
        modalKapat('yorum-modal');
        window.open(ayarlar.google_yorum_link, '_blank');
    } else {
        document.getElementById('gizli-sikayet-kutu').classList.remove('hidden');
    }
}

async function gizliSikayetYolla() {
    const metin = document.getElementById('sikayet-input').value;
    if (!metin.trim()) return alert("Lütfen mesajınızı yazın.");
    await bildirimGonder('🚨 GİZLİ ŞİKAYET', metin, true);
    document.getElementById('sikayet-input').value = '';
    modalKapat('yorum-modal');
}

async function bildirimGonder(tip, mesaj, acil) {
    await db.from('bildirimler').insert([{ masa: 'Masa 1', tip, mesaj, acil }]);
    alert("✅ İsteğiniz anında yönetici paneline iletildi!");
}
function ruletAc() { modalAc('rulet-modal'); }
function ruletCevir() {
    const raw = document.getElementById('rulet-isimler').value;
    const kisiler = raw.split(',').map(s => s.trim()).filter(Boolean);
    if (kisiler.length < 2) return alert("En az 2 isim yazın!");
    let sayac = 0;
    const interval = setInterval(() => {
        document.getElementById('rulet-sonuc').innerText = kisiler[Math.floor(Math.random() * kisiler.length)];
        sayac++;
        if (sayac > 20) {
            clearInterval(interval);
            const secilen = document.getElementById('rulet-sonuc').innerText;
            document.getElementById('rulet-sonuc').innerText = "💸 HESAP: " + secilen.toUpperCase() + "!";
            confetti();
        }
    }, 80);
}

function sallaAc() { modalAc('salla-modal'); }
async function odulCek() {
    const tel = document.getElementById('musteri-tel').value.trim();
    if (tel.length < 10) return alert("Lütfen geçerli bir telefon numarası girin.");
    const oduller = ["🍰 Bedava Sıcak Sufle!", "☕ İki Kişilik Türk Kahvesi!", "🏷️ Hesapta %15 İndirim!", "🥤 Bedava Soğuk İçecek!"];
    const kazanilan = oduller[Math.floor(Math.random() * oduller.length)];
    await db.from('musteriler').insert([{ telefon: tel, kazanilan_odul: kazanilan }]);
    const kutu = document.getElementById('odul-sonuc');
    kutu.innerText = "🎉 TEBRİKLER: " + kazanilan;
    kutu.classList.remove('hidden');
    confetti();
}

function sihirbazAc() { modalAc('sihirbaz-modal'); }
function sihirbazAdim2(tercih) {
    let oneri = urunler[0];
    if (tercih === 'orta' && urunler[1]) oneri = urunler[1];
    if (tercih === 'tatli') oneri = urunler.find(u => u.kategori === 'Tatlı & İçecek') || urunler[0];
    document.getElementById('sihirbaz-icerik').innerHTML = `
        <div class="text-center space-y-3">
            <p class="text-xs text-gray-500">Şefimizin senin için seçtiği en özel lezzet:</p>
            <img src="${oneri.resim_url}" class="w-32 h-32 mx-auto rounded-2xl object-cover shadow">
            <h4 class="font-extrabold text-base text-gray-900">${oneri.ad} (${oneri.fiyat} ₺)</h4>
            <button onclick="sepeteEkle(${oneri.id});modalKapat('sihirbaz-modal')" class="w-full bg-indigo-600 text-white py-3 rounded-xl font-bold">Hemen Sepete Ekle</button>
        </div>`;
}

async function patronGiris() {
    const sifre = prompt("Patron Kokpit Şifresi (Varsayılan: 1234):");
    if (sifre !== ayarlar.patron_sifre) return alert("Hatalı şifre!");
    document.getElementById('musteri-ekrani').classList.add('hidden');
    document.getElementById('patron-ekrani').classList.remove('hidden');
    kokpitBildirimleriYukle();
    kokpitUrunCiz();
    musteriHavuzuYukle();
}

function patronCikis() {
    document.getElementById('patron-ekrani').classList.add('hidden');
    document.getElementById('musteri-ekrani').classList.remove('hidden');
}

async function kokpitBildirimleriYukle() {
    const { data } = await db.from('bildirimler').select('*').order('id', { ascending: false }).limit(15);
    const alan = document.getElementById('kokpit-bildirimler');
    if (!data || !data.length) return;
    alan.innerHTML = data.map(b => `<div class="p-2.5 rounded-xl border ${b.acil ? 'bg-red-50 border-red-200 text-red-700' : 'bg-amber-50 border-amber-200 text-amber-800'} font-bold"><div>${b.masa} • ${b.tip}</div><div class="font-normal text-[11px] mt-0.5">${b.mesaj}</div></div>`).join('');
}

async function musteriHavuzuYukle() {
    const { data } = await db.from('musteriler').select('*').order('id', { ascending: false });
    const alan = document.getElementById('musteri-havuzu-listesi');
    if (!data || !data.length) return;
    alan.innerHTML = data.map(m => `<div class="flex justify-between items-center bg-gray-50 p-2 rounded-xl border"><div><p class="font-bold">${m.telefon}</p><p class="text-[10px] text-gray-500">${m.kazanilan_odul}</p></div><a href="https://wa.me{m.telefon.replace(/\D/g,'')}?text=Seni%20özledik!%20Bu%20akşam%20kahven%20ve%20tatlın%20bizden%20☕🍰" target="_blank" class="bg-emerald-600 text-white px-2.5 py-1.5 rounded-lg font-bold text-[11px]">📲 Geri Çağır</a></div>`).join('');
}

function kokpitUrunCiz() {
    const liste = document.getElementById('kokpit-urunler');
    liste.innerHTML = urunler.map(u => `<div class="flex justify-between items-center border p-2.5 rounded-xl text-xs"><div><p class="font-bold">${u.ad}</p><p class="text-orange-600 font-extrabold">${u.fiyat} ₺</p></div><div class="flex gap-1.5"><button onclick="fiyatGuncelle(${u.id}, ${u.fiyat})" class="bg-gray-100 px-2.5 py-1.5 rounded-lg font-bold">Fiyat</button><button onclick="stokGuncelle(${u.id}, ${!u.stok})" class="${u.stok ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'} px-2.5 py-1.5 rounded-lg font-bold">${u.stok ? 'Stokta' : 'Tükendi'}</button></div></div>`).join('');
}

async function fiyatGuncelle(id, eski) {
    const yeni = prompt("Yeni fiyat (₺):", eski);
    if (yeni && !isNaN(yeni)) await db.from('urunler').update({ fiyat: Number(yeni) }).eq('id', id);
}

async function stokGuncelle(id, yeniStok) {
    await db.from('urunler').update({ stok: yeniStok }).eq('id', id);
}

async function yeniUrunEkle() {
    const ad = prompt("Ürün Adı:");
    const fiyat = prompt("Fiyatı (₺):");
    if (ad && fiyat) await db.from('urunler').insert([{ ad, kategori: 'Kebap & Izgara', fiyat: Number(fiyat), aciklama: 'Şefin özel tarifi' }]);
}

async function acilIndirimTetikle() {
    const yeniDurum = !ayarlar.acil_indirim_aktif;
    await db.from('ayarlar').update({ acil_indirim_aktif: yeniDurum }).eq('id', 1);
    alert(yeniDurum ? "🚨 ACİL İNDİRİM AKTİF! Tüm müşterilerde %20 indirim ve alarm açıldı!" : "Acil indirim kapatıldı.");
}

function modalAc(id) { document.getElementById(id).classList.remove('hidden'); }
function modalKapat(id) { document.getElementById(id).classList.add('hidden'); }

baslat();
