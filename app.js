// ===== TETAPAN =====
// koordinat dan link group datang daripada config.js (dijana oleh build.js)
const SEKOLAH = { lat: CONFIG.lat, lng: CONFIG.lng };
const RADIUS = 30;        // meter
const KETEPATAN_MAKS = 50; // ralat GPS maksimum yang diterima (meter)
const GROUP = CONFIG.group;
const PERINGATAN = { 'Pagi': 12, 'SMART PASTI': 17 };
const KUNCI = 'pasti-rekod';

const SEJARAH = 'pasti-sejarah';
const SIMPAN_HARI = 31; // tempoh simpanan rekod bulanan

const $ = id => document.getElementById(id);
let dibenarkan = false, posisi = null, watch = null;

const baca = () => { try { return JSON.parse(localStorage.getItem(KUNCI)) || {}; } catch { return {}; } };
const simpan = d => { try { localStorage.setItem(KUNCI, JSON.stringify(d)); return true; } catch { return false; } };
const dua = n => String(n).padStart(2, '0');
const masa = d => `${dua(d.getHours() % 12 || 12)}:${dua(d.getMinutes())} ${d.getHours() < 12 ? 'AM' : 'PM'}`;
const tarikh = d => `${dua(d.getDate())}/${dua(d.getMonth() + 1)}/${d.getFullYear()} (${d.toLocaleDateString('ms-MY', { weekday: 'long' })})`;

// Buang rekod yang lebih lama daripada pukul 8 malam terakhir
function bersihkan() {
  const had = new Date(); had.setHours(20, 0, 0, 0);
  if (Date.now() < had) had.setDate(had.getDate() - 1);
  const data = baca();
  for (const k in data) if (data[k].ts < had.getTime()) delete data[k];
  simpan(data);
}

// ===== REKOD BULANAN (dalam telefon ini sahaja) =====
function bacaSejarah() {
  const had = new Date();
  had.setHours(0, 0, 0, 0);
  had.setDate(had.getDate() - (SIMPAN_HARI - 1));
  let data;
  try { data = JSON.parse(localStorage.getItem(SEJARAH)) || {}; } catch { return {}; }
  let dibuang = false;
  for (const k in data) if (data[k].ts < had.getTime()) { delete data[k]; dibuang = true; }
  if (dibuang) tulisSejarah(data);
  return data;
}
function tulisSejarah(d) {
  try { localStorage.setItem(SEJARAH, JSON.stringify(d)); return true; } catch { return false; }
}
function rekodSejarah(nama, sesi, r) {
  const data = bacaSejarah(), d = new Date(r.ts);
  const hari = `${d.getFullYear()}-${dua(d.getMonth() + 1)}-${dua(d.getDate())}`;
  data[`${hari}|${nama}|${sesi}`] = { nama, sesi, masuk: r.masuk, keluar: r.keluar, ts: r.ts };
  return tulisSejarah(data);
}
function paparSejarah() {
  const tapis = $('tapis').value;
  const senarai = Object.values(bacaSejarah())
    .filter(r => !tapis || r.nama === tapis)
    .sort((a, b) => a.ts - b.ts);
  const badan = $('badan');
  badan.textContent = '';
  for (const r of senarai) {
    const d = new Date(r.ts), baris = badan.insertRow();
    for (const v of [`${dua(d.getDate())}/${dua(d.getMonth() + 1)}/${d.getFullYear()}`, r.nama, r.sesi, r.masuk, r.keluar || '-']) {
      baris.insertCell().textContent = v;
    }
  }
  $('jadual').hidden = !senarai.length;
  $('cetak').disabled = !senarai.length;
  $('ringkasan').textContent = senarai.length
    ? `${senarai.length} rekod, ${tapis || 'semua cikgu'}, ${SIMPAN_HARI} hari terakhir.`
    : 'Belum ada rekod. Rekod muncul selepas waktu masuk dihantar.';
}

// ===== LOKASI =====
function jarak(a, b) {
  const r = x => x * Math.PI / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(h));
}
function papar(ok, teks) {
  dibenarkan = ok;
  $('medan').disabled = !ok;
  $('lokasi').classList.toggle('ok', ok);
  $('lokasiTeks').textContent = teks;
}
function nilai(p) {
  posisi = p;
  const m = Math.round(jarak(SEKOLAH, { lat: p.coords.latitude, lng: p.coords.longitude }));
  const acc = Math.round(p.coords.accuracy);
  if (acc > KETEPATAN_MAKS) papar(false, `Isyarat GPS kurang tepat (±${acc} m). Hidupkan lokasi tepat dan berdiri dekat tingkap atau di luar.`);
  else if (m > RADIUS) papar(false, `Anda ${m} m dari PASTI. Datang dalam lingkungan ${RADIUS} m untuk mengisi borang.`);
  else papar(true, `Anda berada di PASTI (${m} m). Borang sudah dibuka.`);
}
function mulaLokasi() {
  if (!navigator.geolocation) return papar(false, 'Telefon atau pelayar ini tidak menyokong lokasi.');
  if (watch !== null) navigator.geolocation.clearWatch(watch);
  posisi = null;
  papar(false, 'Sedang mencari lokasi anda…');
  watch = navigator.geolocation.watchPosition(nilai, e => {
    posisi = null;
    papar(false, e.code === 1 ? 'Lokasi disekat. Benarkan akses lokasi dalam tetapan pelayar.' : 'Lokasi tidak dapat dikesan. Tekan butang di bawah untuk cuba lagi.');
  }, { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 });
}

// ===== BORANG =====
const pilihan = () => ({ nama: $('nama').value, sesi: document.querySelector('[name=sesi]:checked')?.value });

function kemasButang() {
  bersihkan();
  const { nama, sesi } = pilihan();
  const r = baca()[`${nama}|${sesi}`];
  $('hantar').textContent = !r ? 'Hantar Waktu Masuk' : r.keluar ? 'Papar semula mesej' : 'Hantar Waktu Keluar';
  $('hantar').classList.toggle('keluar', !!r && !r.keluar);
  $('info').textContent = !r ? '' : `Waktu masuk: ${r.masuk}` + (r.keluar ? `, keluar: ${r.keluar}` : '');
}

const templat = (nama, sesi, r) => `🌸✨━━━━━━━━━━✨🌸
*KEDATANGAN GURU PASTI AL AZHAR*
🌸✨━━━━━━━━━━✨🌸

📅 Tarikh: ${r.tarikh}
👩‍🏫 Nama: ${nama}
🟢 Waktu Masuk: ${r.masuk}
🔴 Waktu Keluar: ${r.keluar}
📚 Sesi: ${sesi}

🤲 _Semoga Allah memberkati usaha kita_ 🌷`;

$('borang').addEventListener('change', () => { $('hasil').hidden = true; kemasButang(); });
$('borang').addEventListener('submit', e => {
  e.preventDefault();
  // semak semula lokasi semasa butang ditekan
  if (!posisi || Date.now() - posisi.timestamp > 120000) return mulaLokasi();
  nilai(posisi);
  if (!dibenarkan) return;
  bersihkan();
  const { nama, sesi } = pilihan(), data = baca(), k = `${nama}|${sesi}`, kini = new Date();
  let r = data[k];
  if (!r) r = { tarikh: tarikh(kini), masuk: masa(kini), keluar: '', ts: kini.getTime() };
  else if (!r.keluar) r.keluar = masa(kini);
  data[k] = r;
  if (!simpan(data)) $('nota').textContent = 'Amaran: data tidak dapat disimpan. Jangan guna mod peribadi (incognito).';
  const teks = templat(nama, sesi, r);
  if (!rekodSejarah(nama, sesi, r)) $('nota').textContent = 'Amaran: rekod bulanan tidak dapat disimpan.';
  paparSejarah();
  $('mesej').textContent = teks;
  $('kongsi').href = 'https://wa.me/?text=' + encodeURIComponent(teks);
  kemasButang();
  $('hasil').hidden = false;
  $('hasil').scrollIntoView({ behavior: 'smooth' });
});
$('keGroup').onclick = () => {
  navigator.clipboard?.writeText($('mesej').textContent)
    .catch(() => { $('nota').textContent = 'Gagal menyalin. Guna "Cara lain" di bawah.'; });
  window.open(GROUP, '_blank', 'noopener');
};

// ===== CETAK / PDF =====
// salin pilihan nama daripada borang supaya senarai cikgu diubah di satu tempat sahaja
for (const o of $('nama').options) if (o.value) $('tapis').add(new Option(o.value));
$('tapis').onchange = paparSejarah;
$('cetak').onclick = () => {
  paparSejarah();
  const tajuk = document.title, d = new Date();
  // tajuk halaman menjadi nama fail PDF
  document.title = `Rekod PASTI ${$('tapis').value || 'semua'} ${dua(d.getDate())}-${dua(d.getMonth() + 1)}-${d.getFullYear()}`;
  addEventListener('afterprint', () => { document.title = tajuk; }, { once: true });
  window.print();
};
// simpan rekod hari ini yang dibuat sebelum ciri ini ditambah
bersihkan();
for (const [k, r] of Object.entries(baca())) rekodSejarah(...k.split('|'), r);
navigator.storage?.persist?.();
paparSejarah();

// ===== PERINGATAN =====
async function semakPeringatan() {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const reg = await navigator.serviceWorker.ready;
  const data = baca(), kini = new Date();
  for (const k in data) {
    const [nama, sesi] = k.split('|'), r = data[k];
    if (r.keluar || r.diingatkan || kini.getHours() < PERINGATAN[sesi]) continue;
    await reg.showNotification('Jangan lupa clock out', { body: `${nama}, sesi ${sesi}`, icon: 'icon-192.png', tag: k, vibrate: [200, 100, 200] });
    const baru = baca();
    if (baru[k]) { baru[k].diingatkan = true; simpan(baru); }
  }
}
$('notif').onclick = async () => {
  if (!('Notification' in window)) return $('nota').textContent = 'Notifikasi tidak disokong. Untuk iPhone, pasang dahulu melalui Share > Add to Home Screen.';
  const izin = await Notification.requestPermission();
  $('nota').textContent = izin === 'granted' ? 'Notifikasi dihidupkan. Biarkan aplikasi terbuka di latar belakang.' : 'Notifikasi tidak dibenarkan.';
  semakPeringatan();
};
$('kalendar').onclick = () => {
  const d = new Date(), hari = `${d.getFullYear()}${dua(d.getMonth() + 1)}${dua(d.getDate())}`;
  const { sesi } = pilihan();
  if (!sesi) return $('nota').textContent = 'Pilih sesi dahulu (borang mesti dibuka).';
  const j = dua(PERINGATAN[sesi]);
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//PASTI//MS', 'BEGIN:VEVENT',
    `UID:pasti-${PERINGATAN[sesi]}@pasti`, `DTSTAMP:${hari}T000000Z`, `DTSTART:${hari}T${j}0000`, 'DURATION:PT10M',
    'RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR', `SUMMARY:Clock out PASTI (${sesi})`,
    'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY', 'DESCRIPTION:Clock out', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  a.download = 'peringatan-pasti.ics';
  a.click();
};

// ===== TEMA, JAM, MULA =====
function tema(t) {
  document.documentElement.dataset.tema = t;
  $('tema').textContent = t === 'gelap' ? 'Mod biasa' : 'Mod gelap';
}
let t; try { t = localStorage.getItem('pasti-tema'); } catch {}
tema(t || (matchMedia('(prefers-color-scheme: dark)').matches ? 'gelap' : 'biasa'));
$('tema').onclick = () => {
  const baru = document.documentElement.dataset.tema === 'gelap' ? 'biasa' : 'gelap';
  tema(baru); try { localStorage.setItem('pasti-tema', baru); } catch {}
};
function detik() {
  const d = new Date();
  $('jam').textContent = masa(d);
  $('hari').textContent = tarikh(d);
}
detik(); setInterval(detik, 1000);
setInterval(() => { kemasButang(); semakPeringatan(); }, 30000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { paparSejarah(); kemasButang(); mulaLokasi(); semakPeringatan(); } });
$('semak').onclick = mulaLokasi;
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
kemasButang(); mulaLokasi(); semakPeringatan();

// ===== PASANG APLIKASI =====
let tawaran = null;
const sudahPasang = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
$('pasang').hidden = sudahPasang;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); tawaran = e; });
addEventListener('appinstalled', () => { tawaran = null; $('pasang').hidden = true; });
$('butangPasang').onclick = async () => {
  if (tawaran) {
    tawaran.prompt();
    await tawaran.userChoice;
    tawaran = null; // tawaran hanya boleh digunakan sekali
    return;
  }
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  $('caraPasang').textContent = ios
    ? 'iPhone: buka pautan ini dalam Safari, tekan butang Kongsi (Share), kemudian pilih "Add to Home Screen" dan tekan "Add".'
    : 'Android: buka pautan ini dalam Chrome, tekan menu tiga titik, kemudian pilih "Pasang aplikasi" atau "Tambah ke skrin utama".';
  $('caraPasang').hidden = false;
};
