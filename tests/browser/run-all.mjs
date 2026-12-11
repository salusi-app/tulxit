// Menjalankan semua uji browser berurutan. Jalankan `node tests/browser/prepare.mjs` dulu (atau `npm run test:browser`).
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url));
let failed = 0;
for (const f of ['ui.test.mjs', 'live.test.mjs', 'f4.test.mjs', 'vis.test.mjs', 'settings.test.mjs', 'storage.test.mjs', 'coret.test.mjs', 'pwa.test.mjs']) {
  console.log(`\n===== ${f} =====`);
  const r = spawnSync(process.execPath, [join(HERE, f)], { stdio: 'inherit' });
  if (r.status !== 0) failed++;
}
console.log(failed ? `\n${failed} suite GAGAL` : '\nSemua suite browser lulus');
process.exit(failed ? 1 : 0);
