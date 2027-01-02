// ===== TETAPAN =====
// koordinat datang daripada config.js (dijana oleh build.js)
const SEKOLAH = { lat: CONFIG.lat, lng: CONFIG.lng };
const RADIUS = 30;        // meter
const KETEPATAN_MAKS = 50; // ralat GPS maksimum yang diterima (meter)
const PERINGATAN = { 'Pagi': 12, 'SMART PASTI': 17 };
const SEJARAH = 'pasti-sejarah';
const SIMPAN_HARI = 31; // tempoh simpanan rekod bulanan

const $ = id => document.getElementById(id);
let dibenarkan = false, posisi = null, watch = null;

const dua = n => String(n).padStart(2, '0');
const masa = d => `${dua(d.getHours() % 12 || 12)}:${dua(d.getMinutes())} ${d.getHours() < 12 ? 'AM' : 'PM'}`;
const tarikhPendek = d => `${dua(d.getDate())}/${dua(d.getMonth() + 1)}/${d.getFullYear()}`;
const tarikh = d => `${tarikhPendek(d)} (${d.toLocaleDateString('ms-MY', { weekday: 'long' })})`;
const hariISO = d => `${d.getFullYear()}-${dua(d.getMonth() + 1)}-${dua(d.getDate())}`;
const kunciRekod = (hari, nama, sesi) => `${hari}|${nama}|${sesi}`;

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
const cariRekod = (hari, nama, sesi) => bacaSejarah()[kunciRekod(hari, nama, sesi)];
// simpan (atau padam, jika r tiada) satu rekod
function ubahRekod(hari, nama, sesi, r) {
  const data = bacaSejarah(), k = kunciRekod(hari, nama, sesi);
  if (r) data[k] = { ...r, nama, sesi };
  else delete data[k];
  const ok = tulisSejarah(data);
  if (!ok) $('nota').textContent = 'Amaran: rekod tidak dapat disimpan. Jangan guna mod peribadi (incognito).';
  return ok;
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
    for (const v of [tarikhPendek(d), r.nama, r.sesi, r.masuk, r.keluar || '-']) {
      baris.insertCell().textContent = v;
    }
  }
  $('jadual').hidden = !senarai.length;
  $('cetak').disabled = !senarai.length;
  $('ringkasan').textContent = senarai.length
    ? `${senarai.length} rekod, ${tapis || 'semua cikgu'}, ${SIMPAN_HARI} hari terakhir.`
    : 'Belum ada rekod. Rekod muncul selepas waktu masuk atau cuti dihantar.';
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

// ===== MESEJ WHATSAPP =====
const templat = r => `🌸✨━━━━━━━━━━✨🌸
*KEDATANGAN GURU PASTI AL AZHAR*
🌸✨━━━━━━━━━━✨🌸

📅 Tarikh: ${tarikh(new Date(r.ts))}
👩‍🏫 Nama: ${r.nama}
🟢 Waktu Masuk: ${r.masuk}
🔴 Waktu Keluar: ${r.keluar}
📚 Sesi: ${r.sesi}

🤲 _Semoga Allah memberkati usaha kita_ 🌷`;

// buka WhatsApp terus dengan mesej siap diisi; cikgu pilih kumpulan dan tekan hantar
function kongsi(r) {
  const teks = templat(r), url = 'https://wa.me/?text=' + encodeURIComponent(teks);
  $('mesej').textContent = teks;
  $('kongsi').href = url;
  $('hasil').hidden = false;
  window.open(url, '_blank', 'noopener');
}

// ===== BORANG KEHADIRAN =====
const pilihan = () => ({ nama: $('nama').value, sesi: $('borang').elements.sesi.value });

function kemasButang() {
  const { nama, sesi } = pilihan();
  const r = cariRekod(hariISO(new Date()), nama, sesi);
  $('hantar').textContent = !r ? 'Hantar Waktu Masuk' : r.keluar ? 'Hantar semula mesej' : 'Hantar Waktu Keluar';
  $('hantar').classList.toggle('keluar', !!r && !r.keluar);
  $('info').textContent = !r ? '' : r.cuti ? `Sesi ini direkod sebagai ${r.masuk}.`
    : `Waktu masuk: ${r.masuk}` + (r.keluar ? `, keluar: ${r.keluar}` : '');
}

$('borang').addEventListener('change', () => { $('hasil').hidden = true; kemasButang(); });
$('borang').addEventListener('submit', e => {
  e.preventDefault();
  // semak semula lokasi semasa butang ditekan
  if (!posisi || Date.now() - posisi.timestamp > 120000) return mulaLokasi();
  nilai(posisi);
  if (!dibenarkan) return;
  const { nama, sesi } = pilihan(), kini = new Date(), hari = hariISO(kini);
  let r = cariRekod(hari, nama, sesi);
  if (!r) r = { nama, sesi, masuk: masa(kini), keluar: '', ts: kini.getTime() };
  else if (!r.keluar) r.keluar = masa(kini);
  ubahRekod(hari, nama, sesi, r);
  kongsi(r);
  paparSejarah();
  kemasButang();
});

// ===== BORANG CUTI (tanpa semakan lokasi) =====
function pilihanCuti() {
  const f = $('borangCuti').elements;
  return { nama: f.nama.value, jenis: f.jenis.value, sesi: f.sesi.value, hari: f.tarikh.value };
}
function kemasCuti() {
  const { nama, sesi, hari } = pilihanCuti();
  const r = cariRekod(hari, nama, sesi);
  const hadir = !!r && !r.cuti;
  $('hantarCuti').disabled = hadir;
  $('batalCuti').hidden = !r?.cuti;
  $('infoCuti').textContent = !r ? '' : hadir ? 'Waktu masuk sudah direkod untuk sesi ini, jadi cuti tidak boleh dihantar.'
    : `Sudah direkod: ${r.masuk}. Hantar semula untuk menukar jenis cuti.`;
}
$('borangCuti').addEventListener('change', () => { $('hasil').hidden = true; kemasCuti(); });
$('borangCuti').addEventListener('submit', e => {
  e.preventDefault();
  const { nama, jenis, sesi, hari } = pilihanCuti();
  const lama = cariRekod(hari, nama, sesi);
  if (lama && !lama.cuti) return kemasCuti();
  // cuti tiada clock out, jadi waktu keluar terus diisi "-"
  const r = { nama, sesi, masuk: jenis, keluar: '-', cuti: true, ts: new Date(`${hari}T00:00`).getTime() };
  ubahRekod(hari, nama, sesi, r);
  kongsi(r);
  paparSejarah();
  kemasCuti(); kemasButang();
});
$('batalCuti').onclick = () => {
  const { nama, sesi, hari } = pilihanCuti();
  ubahRekod(hari, nama, sesi);
  $('hasil').hidden = true;
  paparSejarah();
  kemasCuti(); kemasButang();
  $('infoCuti').textContent = 'Cuti dibatalkan. Maklumkan juga dalam kumpulan WhatsApp.';
};

// ===== TUKAR BORANG =====
function pilihMod(cuti) {
  $('panelHadir').hidden = cuti;
  $('borangCuti').hidden = !cuti;
  $('hasil').hidden = true;
  $('modHadir').setAttribute('aria-pressed', !cuti);
  $('modCuti').setAttribute('aria-pressed', cuti);
}
$('modHadir').onclick = () => pilihMod(false);
$('modCuti').onclick = () => pilihMod(true);

// ===== CETAK / PDF =====
// salin pilihan nama daripada borang supaya senarai cikgu diubah di satu tempat sahaja
for (const o of $('nama').options) {
  $('namaCuti').add(new Option(o.text, o.value));
  if (o.value) $('tapis').add(new Option(o.value));
}
const hariIni = hariISO(new Date());
$('tarikhCuti').value = hariIni;
// elak tarikh yang sudah melepasi tempoh simpanan rekod
const awal = new Date(); awal.setDate(awal.getDate() - (SIMPAN_HARI - 1));
$('tarikhCuti').min = hariISO(awal);
$('tapis').onchange = paparSejarah;
$('cetak').onclick = () => {
  paparSejarah();
  const tajuk = document.title, d = new Date();
  // tajuk halaman menjadi nama fail PDF
  document.title = `Rekod PASTI ${$('tapis').value || 'semua'} ${dua(d.getDate())}-${dua(d.getMonth() + 1)}-${d.getFullYear()}`;
  addEventListener('afterprint', () => { document.title = tajuk; }, { once: true });
  window.print();
};
navigator.storage?.persist?.();
paparSejarah();

// ===== PERINGATAN =====
async function semakPeringatan() {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const reg = await navigator.serviceWorker.ready;
  const kini = new Date(), hari = hariISO(kini);
  for (const [k, r] of Object.entries(bacaSejarah())) {
    if (!k.startsWith(hari) || r.keluar || r.diingatkan || kini.getHours() < PERINGATAN[r.sesi]) continue;
    await reg.showNotification('Jangan lupa clock out', { body: `${r.nama}, sesi ${r.sesi}`, icon: 'icon-192.png', tag: k, vibrate: [200, 100, 200] });
    ubahRekod(hari, r.nama, r.sesi, { ...r, diingatkan: true });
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
if ('serviceWorker' in navigator) {
  const adaVersiLama = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').then(reg => {
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update(); });
  });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (adaVersiLama) location.reload(); });
}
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
