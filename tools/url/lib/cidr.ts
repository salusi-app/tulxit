// Kalkulator CIDR/subnet IPv4 dan IPv6 (BigInt untuk IPv6). Tanpa dependensi.
export interface V4Info {
  kind: 'v4'; ip: string; prefix: number; netmask: string; wildcard: string; network: string; broadcast: string;
  first: string; last: string; total: number; usable: number; ipClass: string; scope: string; binaryMask: string; cidr: string;
}
export interface V6Info {
  kind: 'v6'; ip: string; prefix: number; network: string; first: string; last: string; total: string; scope: string; expanded: string; cidr: string;
}

const u32 = (n: number) => n >>> 0;
export function parseV4(s: string): number {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(s.trim());
  if (!m) throw new Error(`Alamat IPv4 tidak valid: "${s.trim()}"`);
  const o = m.slice(1).map(Number);
  if (o.some((x) => x > 255)) throw new Error(`Setiap oktet IPv4 harus 0–255: "${s.trim()}"`);
  return u32((o[0] << 24) | (o[1] << 16) | (o[2] << 8) | o[3]);
}
export const fmtV4 = (n: number) => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
const maskOf = (p: number) => (p === 0 ? 0 : u32(0xffffffff << (32 - p)));

/** Mask desimal berpunggung "255.255.255.0" → panjang prefix; null bila bukan mask berurutan. */
export function maskToPrefix(mask: string): number | null {
  const n = parseV4(mask);
  const inv = u32(~n);
  if ((inv & (inv + 1)) !== 0 && inv !== 0xffffffff) return null;
  let p = 0; for (let i = 31; i >= 0 && (n >>> i) & 1; i--) p++;
  return p;
}

function v4Scope(n: number): string {
  const a = n >>> 24, b = (n >>> 16) & 255;
  if (a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)) return 'private';
  if (a === 127) return 'loopback';
  if (a === 169 && b === 254) return 'link-local';
  if (a === 100 && b >= 64 && b <= 127) return 'cgnat';
  if (a >= 224 && a <= 239) return 'multicast';
  if (a >= 240) return 'reserved';
  if (a === 0) return 'this-network';
  if ((a === 192 && b === 0 && ((n >>> 8) & 255) === 2) || (a === 198 && b === 51) || (a === 203 && b === 0)) return 'documentation';
  return 'public';
}

export function analyzeV4(input: string): V4Info {
  const t = input.trim();
  let ip: number, prefix: number;
  const slash = /^(\S+)\s*\/\s*(\S+)$/.exec(t), space = /^(\S+)\s+(\d+\.\d+\.\d+\.\d+)$/.exec(t);
  if (slash) {
    ip = parseV4(slash[1]);
    if (/^\d+\.\d+\.\d+\.\d+$/.test(slash[2])) { const p = maskToPrefix(slash[2]); if (p === null) throw new Error('Netmask tidak berurutan (bukan CIDR yang sah).'); prefix = p; }
    else { prefix = Number(slash[2]); if (!/^\d+$/.test(slash[2]) || prefix > 32) throw new Error('Prefix IPv4 harus 0–32.'); }
  } else if (space) { ip = parseV4(space[1]); const p = maskToPrefix(space[2]); if (p === null) throw new Error('Netmask tidak berurutan (bukan CIDR yang sah).'); prefix = p; }
  else { ip = parseV4(t); prefix = 32; }
  const mask = maskOf(prefix), net = u32(ip & mask), bc = u32(net | ~mask);
  const total = 2 ** (32 - prefix);
  const usable = prefix >= 31 ? total : total - 2;
  const first = prefix >= 31 ? net : net + 1, last = prefix >= 31 ? bc : bc - 1;
  const a = ip >>> 24;
  return {
    kind: 'v4', ip: fmtV4(ip), prefix, netmask: fmtV4(mask), wildcard: fmtV4(u32(~mask)), network: fmtV4(net), broadcast: fmtV4(bc),
    first: fmtV4(first), last: fmtV4(last), total, usable, ipClass: a < 128 ? 'A' : a < 192 ? 'B' : a < 224 ? 'C' : a < 240 ? 'D' : 'E', scope: v4Scope(ip),
    binaryMask: fmtV4(mask).split('.').map((o) => Number(o).toString(2).padStart(8, '0')).join('.'), cidr: `${fmtV4(net)}/${prefix}`,
  };
}

/** Bagi jaringan jadi subnet berprefix lebih panjang (maks 256 hasil). */
export function splitV4(network: string, prefix: number, newPrefix: number, max = 256): { subnets: string[]; total: number } {
  if (!Number.isInteger(newPrefix) || newPrefix < prefix || newPrefix > 32) throw new Error(`Prefix baru harus antara ${prefix} dan 32.`);
  const base = u32(parseV4(network) & maskOf(prefix)), count = 2 ** (newPrefix - prefix), step = 2 ** (32 - newPrefix);
  const subnets: string[] = [];
  for (let i = 0; i < Math.min(count, max); i++) subnets.push(`${fmtV4(u32(base + i * step))}/${newPrefix}`);
  return { subnets, total: count };
}

/** Rentang IP (awal–akhir) → daftar CIDR terkecil yang menutup rentang itu persis. */
export function rangeToCidrs(start: string, end: string): string[] {
  let a = parseV4(start); const b = parseV4(end);
  if (a > b) throw new Error('IP awal harus lebih kecil dari IP akhir.');
  const out: string[] = [];
  while (a <= b) {
    let size = a === 0 ? 2 ** 32 : a & -a;
    while (a + size - 1 > b) size /= 2;
    out.push(`${fmtV4(a)}/${32 - Math.log2(size)}`);
    a += size;
    if (a > 0xffffffff) break;
  }
  return out;
}

export function containsV4(cidr: string, ip: string): boolean {
  const i = analyzeV4(cidr), x = parseV4(ip), m = maskOf(i.prefix);
  return u32(x & m) === u32(parseV4(i.network));
}

// ---------- IPv6 ----------
export function parseV6(s: string): bigint {
  let t = s.trim().toLowerCase();
  if (t.startsWith('[') && t.endsWith(']')) t = t.slice(1, -1);
  t = t.replace(/%.*$/, '');
  const v4 = /(\d+\.\d+\.\d+\.\d+)$/.exec(t);
  if (v4) { const n = parseV4(v4[1]); t = t.slice(0, -v4[1].length) + ((n >>> 16).toString(16)) + ':' + ((n & 0xffff).toString(16)); }
  if ((t.match(/::/g) ?? []).length > 1) throw new Error(`Alamat IPv6 tidak valid: "${s.trim()}"`);
  let groups: string[];
  if (t.includes('::')) {
    const [l, r] = t.split('::'), L = l ? l.split(':') : [], R = r ? r.split(':') : [];
    const fill = 8 - L.length - R.length;
    if (fill < 1) throw new Error(`Alamat IPv6 tidak valid: "${s.trim()}"`);
    groups = [...L, ...Array(fill).fill('0'), ...R];
  } else groups = t.split(':');
  if (groups.length !== 8 || groups.some((g) => !/^[0-9a-f]{1,4}$/.test(g))) throw new Error(`Alamat IPv6 tidak valid: "${s.trim()}"`);
  return groups.reduce((acc, g) => (acc << 16n) | BigInt(parseInt(g, 16)), 0n);
}
export function fmtV6(n: bigint, compress = true): string {
  const g = Array.from({ length: 8 }, (_, i) => Number((n >> BigInt((7 - i) * 16)) & 0xffffn).toString(16));
  if (!compress) return g.join(':');
  let best = -1, bestLen = 0;
  for (let i = 0; i < 8;) { if (g[i] !== '0') { i++; continue; } let j = i; while (j < 8 && g[j] === '0') j++; if (j - i > bestLen) { best = i; bestLen = j - i; } i = j; }
  if (bestLen < 2) return g.join(':');
  return `${g.slice(0, best).join(':')}::${g.slice(best + bestLen).join(':')}`;
}
const expand6 = (n: bigint) => Array.from({ length: 8 }, (_, i) => Number((n >> BigInt((7 - i) * 16)) & 0xffffn).toString(16).padStart(4, '0')).join(':');
function v6Scope(n: bigint): string {
  if (n === 0n) return 'unspecified';
  if (n === 1n) return 'loopback';
  const top = Number(n >> 112n);
  if ((top & 0xffc0) === 0xfe80) return 'link-local';
  if ((top & 0xfe00) === 0xfc00) return 'unique-local';
  if ((top & 0xff00) === 0xff00) return 'multicast';
  if (Number(n >> 96n) === 0x20010db8) return 'documentation';
  if ((top & 0xe000) === 0x2000) return 'global-unicast';
  return 'reserved';
}
export function analyzeV6(input: string): V6Info {
  const m = /^(\S+?)\s*(?:\/\s*(\d+))?$/.exec(input.trim());
  if (!m) throw new Error('Alamat IPv6 tidak valid.');
  const ip = parseV6(m[1]), prefix = m[2] === undefined ? 128 : Number(m[2]);
  if (prefix > 128) throw new Error('Prefix IPv6 harus 0–128.');
  const host = 128n - BigInt(prefix), mask = ((1n << 128n) - 1n) ^ ((1n << host) - 1n);
  const net = ip & mask, last = net | ((1n << host) - 1n);
  return { kind: 'v6', ip: fmtV6(ip), prefix, network: fmtV6(net), first: fmtV6(net), last: fmtV6(last), total: (1n << host).toString(), scope: v6Scope(ip), expanded: expand6(ip), cidr: `${fmtV6(net)}/${prefix}` };
}

export function analyze(input: string): V4Info | V6Info {
  const t = input.trim();
  if (!t) throw new Error('Masukkan alamat IP atau CIDR.');
  return t.includes(':') ? analyzeV6(t) : analyzeV4(t);
}
