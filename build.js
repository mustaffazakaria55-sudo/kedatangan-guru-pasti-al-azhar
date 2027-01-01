// Bina folder dist/ dan jana config.js daripada .env (atau Environment variables Netlify)
const fs = require('fs');

if (fs.existsSync('.env')) {
  for (const baris of fs.readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const m = baris.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const { SEKOLAH_LAT, SEKOLAH_LNG } = process.env;
const kurang = Object.entries({ SEKOLAH_LAT, SEKOLAH_LNG })
  .filter(([, v]) => !v).map(([k]) => k);
if (kurang.length) throw new Error('Tetapan tiada: ' + kurang.join(', '));
const lat = Number(SEKOLAH_LAT), lng = Number(SEKOLAH_LNG);
if (!Number.isFinite(lat) || !Number.isFinite(lng)) throw new Error('Koordinat mesti nombor.');

fs.rmSync('dist', { recursive: true, force: true });
fs.mkdirSync('dist');
for (const f of ['app.js', 'manifest.webmanifest', 'logo.png', 'icon-192.png', 'icon-512.png']) {
  fs.copyFileSync(f, `dist/${f}`);
}
fs.writeFileSync('dist/config.js', `window.CONFIG = ${JSON.stringify({ lat, lng })};\n`);

// CSS dimasukkan terus ke dalam HTML supaya paparan pertama tidak menunggu fail tambahan
const css = fs.readFileSync('style.css', 'utf8');
const html = fs.readFileSync('index.html', 'utf8')
  .replace('<link rel="stylesheet" href="style.css">', () => `<style>${css}</style>`);
fs.writeFileSync('dist/index.html', html);

// versi cache dijana daripada isi fail, jadi tidak perlu dinaikkan secara manual
const hash = require('crypto').createHash('sha256');
for (const f of fs.readdirSync('dist').sort()) hash.update(fs.readFileSync(`dist/${f}`));
const sw = fs.readFileSync('sw.js', 'utf8');
hash.update(sw);
fs.writeFileSync('dist/sw.js', sw.replace('__VERSI__', hash.digest('hex').slice(0, 8)));

console.log('Siap: folder dist/');
