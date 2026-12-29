/**
 * Reads Gitar Okulum desktop app's local storage & IndexedDB (read-only)
 * from %APPDATA%\gitar-okulum and writes a clean JSON snapshot into
 * public/gitar-okulum-snapshot.json so Kişisel Asistan can import it in 1 click.
 */
import fs from 'node:fs';
import path from 'node:path';

const appData = process.env.APPDATA || '';
const gitarAppData = path.join(appData, 'gitar-okulum');
const lsDir = path.join(gitarAppData, 'Local Storage', 'leveldb');
const idbDir = path.join(gitarAppData, 'IndexedDB', 'http_127.0.0.1_47321.indexeddb.leveldb');

const gdone = {};
const songs = new Set();

function scanFiles(dir, extList, onBuf) {
  if (!fs.existsSync(dir)) return;
  for (const name of fs.readdirSync(dir)) {
    if (!extList.some((e) => name.endsWith(e))) continue;
    try {
      const buf = fs.readFileSync(path.join(dir, name));
      onBuf(buf);
    } catch {
      // ignore locked files while Gitar Okulum is running
    }
  }
}

// 1. Read localStorage.gdone from leveldb logs/tables (latest JSON wins)
scanFiles(lsDir, ['.log', '.ldb'], (buf) => {
  const txt = buf.toString('latin1');
  const regex = /gdone[^\x7B]*(\{[^{}]*\})/g;
  let m;
  while ((m = regex.exec(txt)) !== null) {
    try {
      const parsed = JSON.parse(m[1]);
      for (const [k, v] of Object.entries(parsed)) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(k) && Array.isArray(v)) {
          gdone[k] = Array.from(new Set([...(gdone[k] || []), ...v.map(Number)])).sort((a, b) => a - b);
        }
      }
    } catch {
      // skip partial chunks
    }
  }
});

// 2. Read song names stored in IndexedDB (V8 structured clone format: `name` + `c` + <len> + utf16le)
scanFiles(idbDir, ['.log', '.ldb'], (buf) => {
  const marker = Buffer.from('namec');
  let idx = 0;
  while ((idx = buf.indexOf(marker, idx)) !== -1) {
    const byteLen = buf[idx + 5];
    if (byteLen >= 2 && byteLen <= 200 && byteLen % 2 === 0 && idx + 6 + byteLen <= buf.length) {
      const candidate = buf.slice(idx + 6, idx + 6 + byteLen).toString('utf16le').trim();
      if (candidate.length >= 2 && !/[\x00-\x1f]/.test(candidate)) {
        songs.add(candidate);
      }
    }
    idx += 5;
  }
  // Fallback for V8 OneByteString (`name` + `"` + <len> + latin1)
  const markerOne = Buffer.from('name"');
  let idx2 = 0;
  while ((idx2 = buf.indexOf(markerOne, idx2)) !== -1) {
    const byteLen = buf[idx2 + 5];
    if (byteLen >= 2 && byteLen <= 120 && idx2 + 6 + byteLen <= buf.length) {
      const candidate = buf.slice(idx2 + 6, idx2 + 6 + byteLen).toString('utf8').trim();
      if (candidate.length >= 2 && !/[\x00-\x1f]/.test(candidate) && !/^(data|songs|files|id)$/.test(candidate)) {
        songs.add(candidate);
      }
    }
    idx2 += 5;
  }
});

const outPath = path.join(process.cwd(), 'public', 'gitar-okulum-snapshot.json');
const snapshot = {
  source: 'gitar-okulum',
  exportedAt: new Date().toISOString(),
  gdone,
  songs: Array.from(songs),
};
fs.writeFileSync(outPath, JSON.stringify(snapshot, null, 2), 'utf8');
console.log('Gitar Okulum snapshot yazıldı:', outPath);
console.log(JSON.stringify(snapshot, null, 2));
