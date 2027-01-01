# Kedatangan Guru PASTI Al Azhar

PWA untuk guru rekod waktu masuk dan keluar, kemudian hantar mesej ke kumpulan WhatsApp.

## Ciri-ciri
- Borang hanya dibuka dalam lingkungan 30 m dari PASTI (ralat GPS maksimum 50 m)
- Sesi Pagi dan SMART PASTI
- Terus buka WhatsApp dengan mesej siap diisi (cikgu pilih kumpulan dan tekan hantar)
- Borang cuti (Tahunan, Sakit, Kecemasan, Bersalin) tanpa semakan lokasi; direkod dalam jadual yang sama
- Rekod 31 hari disimpan dalam telefon, boleh dicetak atau disimpan sebagai PDF
- Peringatan clock out (notifikasi atau kalendar telefon)
- Mod gelap, boleh dipasang di telefon, cache untuk kegunaan luar talian

## Tetapan
Salin `.env.example` kepada `.env`, kemudian isi nilai sebenar:

| Nama | Keterangan |
|---|---|
| `SEKOLAH_LAT` | Latitud PASTI |
| `SEKOLAH_LNG` | Longitud PASTI |

`RADIUS`, `KETEPATAN_MAKS` dan masa `PERINGATAN` diubah di bahagian atas `app.js`.
Senarai nama cikgu diubah dalam `index.html`.

## Jalankan di komputer
Perlu Node.js 16 atau lebih baharu.

```bash
node build.js
npx serve dist
```

Jangan buka `index.html` terus: `config.js` hanya wujud dalam `dist/`.

## Deploy ke Netlify
1. Push kod ke GitHub.
2. Di Netlify, import repositori itu.
3. Tambah dua nilai di atas dalam **Environment variables**.
4. Deploy. `netlify.toml` akan menjalankan `node build.js` dan menerbitkan `dist/`.

Jika guna cara seret dan lepas, jalankan `node build.js` dahulu dan muat naik folder `dist/` sahaja.

Versi cache dijana secara automatik oleh `build.js`.

## Nota keselamatan
- `.env` tidak dimasukkan ke Git, tetapi nilainya **tetap boleh dilihat** oleh sesiapa yang membuka laman ini (melalui `config.js`).
- Semakan lokasi dibuat di telefon, jadi ia boleh dipintas. Jangan anggap ia bukti kehadiran yang kukuh.
- Rekod disimpan dalam telefon sahaja. Status borang harian bermula semula selepas tengah malam; rekod bulanan dibuang selepas 31 hari.
