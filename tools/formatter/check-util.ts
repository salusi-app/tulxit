let fail = 0;
const ser = (v: unknown) => JSON.stringify(v, (_k, x) => (typeof x === 'bigint' ? `${x}n` : x));
export const eq = (n: string, a: unknown, b: unknown, detail?: string) => { const ok = ser(a) === ser(b); if (!ok) fail++; console.log(ok ? 'PASS' : 'FAIL', n, ok ? '' : `\n  got ${ser(a)}\n  exp ${ser(b)}${detail ? `\n  ${detail}` : ''}`); };
export const throws = (n: string, f: () => unknown, re?: RegExp) => { try { f(); fail++; console.log('FAIL', n, '(tidak error)'); } catch (e) { const ok = !re || re.test(String(e)); if (!ok) fail++; console.log(ok ? 'PASS' : 'FAIL', n, ok ? '' : String(e)); } };
export const finish = () => { console.log(fail ? `\n${fail} GAGAL` : '\nSemua lulus'); if (fail) process.exit(1); };
