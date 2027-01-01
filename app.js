const URL = "https://supabase.co";
const KEY = "sb_publishable_kQ9kx4s0IbLqAMV_mqvC4w_L3lybulL";
const masaNo = new URLSearchParams(location.search).get("masa") || "1";
let dil = "TR", sepet = [], urunler = [];

async function api(tablo, metod = "GET", veri = null, filtre = "") {
  const opt = { method: metod, headers: { "apikey": KEY, "Authorization": "Bearer " + KEY, "Content-Type": "application/json", "Prefer": "return=representation" } };
  if (veri) opt.body = JSON.stringify(veri);
  const r = await fetch(`${URL}/rest/v1/${tablo}${filtre}`, opt);
  return r.ok ? r.json() : [];
}

function zilCal() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [880, 1100, 880, 1320].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = f; o.connect(g); g.connect(ctx.destination);
      o.start(ctx.currentTime + i * 0.15); o.stop(ctx.currentTime + i * 0.15 + 0.14);
    });
  } catch (e) {}
}
async function cagriGonder(tip, mesaj, acil = false) {
  await api("bildirimler", "POST", { masa: "Masa " + masaNo, tip, mesaj, acil });
  alert(dil === "TR" ? "✅ İsteğiniz kasaya iletildi!" : "✅ Sent to counter!");
}

function carkCevir() {
  const oduller = dil === "TR" ? ["🍰 Bedava Sufle!", "☕ İki Türk Kahvesi!", "🏷️ %15 İndirim!", "🥤 Bedava İçecek!"] : ["🍰 Free Souffle!", "☕ Two Coffees!", "🏷️ 15% Discount!", "🥤 Free Drink!"];
  const secilen = oduller[Math.floor(Math.random() * oduller.length)];
  const kutu = document.getElementById("cark-sonuc");
  kutu.innerText = "🎉 " + secilen;
  kutu.style.display = "block";
}

async function odulKaydet() {
  const tel = document.getElementById("tel-inp").value.trim();
  const odul = document.getElementById("cark-sonuc").innerText;
  if (tel.length < 10) return alert(dil === "TR" ? "Geçerli telefon girin." : "Enter valid phone.");
  await api("musteriler", "POST", { telefon: tel, kazanilan_odul: odul });
  alert(dil === "TR" ? "✅ Hediyeniz tanımlandı!" : "✅ Reward saved!");
  kapat("cark-mod");
}

function dilDegis() {
  dil = dil === "TR" ? "EN" : "TR";
  document.getElementById("dil-btn").innerText = dil === "TR" ? "🇬🇧 EN" : "🇹🇷 TR";
  document.getElementById("t-garson").innerText = dil === "TR" ? "Garson Çağır" : "Call Waiter";
  document.getElementById("t-hesap").innerText = dil === "TR" ? "Hesap İste" : "Ask Bill";
  document.getElementById("t-puan").innerText = dil === "TR" ? "Bizi Puanla" : "Rate Us";
  document.getElementById("t-cark").innerText = dil === "TR" ? "Şans Çarkı" : "Lucky Wheel";
}

function ac(id) { document.getElementById(id).style.display = "flex"; }
function kapat(id) { document.getElementById(id).style.display = "none"; }
