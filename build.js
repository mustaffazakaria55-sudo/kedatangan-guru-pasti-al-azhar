// Bina folder dist/ dan jana config.js daripada .env (atau Environment variables Netlify)
const fs = require('fs');

if (fs.existsSync('.env')) {
  for (const baris of fs.readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const m = baris.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const { SEKOLAH_LAT, SEKOLAH_LNG, WHATSAPP_GROUP } = process.env;
const kurang = Object.entries({ SEKOLAH_LAT, SEKOLAH_LNG, WHATSAPP_GROUP })
  .filter(([, v]) => !v).map(([k]) => k);
if (kurang.length) throw new Error('Tetapan tiada: ' + kurang.join(', '));
const lat = Number(SEKOLAH_LAT), lng = Number(SEKOLAH_LNG);
if (!Number.isFinite(lat) || !Number.isFinite(lng)) throw new Error('Koordinat mesti nombor.');

fs.rmSync('dist', { recursive: true, force: true });
fs.mkdirSync('dist');
for (const f of ['index.html', 'style.css', 'app.js', 'sw.js', 'manifest.webmanifest', 'logo.png', 'icon-192.png', 'icon-512.png']) {
  fs.copyFileSync(f, `dist/${f}`);
}
fs.writeFileSync('dist/config.js', `window.CONFIG = ${JSON.stringify({ lat, lng, group: WHATSAPP_GROUP })};\n`);
console.log('Siap: folder dist/');
