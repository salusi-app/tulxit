// Uji logika Generator. Jalankan: npm run check:generator
import { eq, throws, finish } from '../formatter/check-util';
import { uuidv1, uuidv4, uuidv7, ulid, nanoid, ksuid, generateIds, inspectId, KSUID_EPOCH } from './lib/ids';
import { randomUUID } from 'node:crypto';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-([0-9a-f])[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

// v4
eq('v4 format', UUID.test(uuidv4()) && uuidv4()[14] === '4', true);
eq('v4 dikenali Node', /^[0-9a-f-]{36}$/.test(randomUUID()) && inspectId(randomUUID()).type, 'UUID v4');
eq('v4 unik 1000', new Set(Array.from({ length: 1000 }, uuidv4)).size, 1000);

// v7: waktu terbaca, berurut, versi 7
const t0 = Date.UTC(2024, 0, 15, 10, 30, 0);
const u7 = uuidv7(t0);
eq('v7 versi', u7[14], '7');
eq('v7 varian', /^[89ab]$/.test(u7[19]), true);
eq('v7 prefix = ms hex', u7.replace(/-/g, '').slice(0, 12), t0.toString(16).padStart(12, '0'));
eq('v7 inspect waktu', inspectId(u7).time?.toISOString(), '2024-01-15T10:30:00.000Z');
const many = Array.from({ length: 5000 }, () => uuidv7(t0 + 1));
eq('v7 monoton dalam ms sama', [...many].sort().join() === many.join(), true);
eq('v7 unik', new Set(many).size, many.length);

// v1: vektor dari RFC 9562 (A.1): 2022-02-22 19:22:22 UTC -> C232AB00-9414-11EC-...
const u1 = uuidv1(Date.UTC(2022, 1, 22, 19, 22, 22));
eq('v1 versi/varian', UUID.test(u1) && u1[14] === '1', true);
eq('v1 inspect waktu', inspectId(u1).time?.toISOString(), '2022-02-22T19:22:22.000Z');
eq('v1 time_low sesuai RFC', u1.slice(0, 13), 'c232ab00-9414');
eq('v1 node multicast', (parseInt(u1.slice(24, 26), 16) & 1), 1);
// vektor RFC 9562 v1: C232AB00-9414-11EC-B3C8-9F6BDECED846
eq('v1 inspect vektor RFC', inspectId('C232AB00-9414-11EC-B3C8-9F6BDECED846').time?.toISOString(), '2022-02-22T19:22:22.000Z');
// vektor RFC 9562 v7: 017F22E2-79B0-7CC3-98C4-DC0C0C07398F -> 0x017F22E279B0 ms
eq('v7 inspect vektor RFC', inspectId('017F22E2-79B0-7CC3-98C4-DC0C0C07398F').time?.getTime(), 0x017f22e279b0);

// ULID: vektor dari spesifikasi ulid
eq('ulid inspect vektor oklog', inspectId('01ARZ3NDEKTSV4RRFFQ69G5FAV').time?.getTime(), 1469922850259);
const ul = ulid(1469922850259);
eq('ulid panjang+prefix', [ul.length, ul.slice(0, 10)], [26, '01ARZ3NDEK']);
const uls = Array.from({ length: 3000 }, () => ulid(1469922850259));
eq('ulid monoton', [...uls].sort().join() === uls.join() && new Set(uls).size === uls.length, true);
eq('ulid round-trip waktu acak', inspectId(ulid(1700000000123)).time?.getTime(), 1700000000123);
eq('ulid overflow karakter pertama', inspectId('8ZZZZZZZZZZZZZZZZZZZZZZZZZ').valid, false);

// NanoID
eq('nanoid panjang', [nanoid().length, nanoid(5).length], [21, 5]);
eq('nanoid alfabet', /^[ab]+$/.test(nanoid(200, 'ab')), true);
const cnt: Record<string, number> = {};
for (let i = 0; i < 30; i++) for (const c of nanoid(1000, 'abc')) cnt[c] = (cnt[c] ?? 0) + 1;
eq('nanoid tanpa bias (alfabet 3)', Object.values(cnt).length === 3 && Object.values(cnt).every((n) => Math.abs(n - 10000) < 500), true);
throws('nanoid alfabet 1', () => nanoid(5, 'a'), /Alfabet/);

// KSUID: contoh README segmentio/ksuid, timestamp 107608047 (+1400000000) = 2017-10-10T04:00:47Z
const ks = inspectId('0ujtsYcgvSTl8PAuAdqWYSMnLOv');
eq('ksuid vektor', [ks.type, ks.time?.toISOString()], ['KSUID', '2017-10-10T04:00:47.000Z']);
const k2 = ksuid(Date.UTC(2020, 0, 1));
eq('ksuid panjang+waktu', [k2.length, inspectId(k2).time?.toISOString()], [27, '2020-01-01T00:00:00.000Z']);
eq('ksuid epoch konstan', KSUID_EPOCH, 1400000000);

// inspect lain
eq('nil', inspectId('00000000-0000-0000-0000-000000000000').type, 'UUID nil');
eq('tanpa hyphen', inspectId(u7.replace(/-/g, '')).type, 'UUID v7');
eq('braces', inspectId('{' + uuidv4() + '}').type, 'UUID v4');
eq('ngawur', inspectId('halo dunia').valid, false);

// opsi massal
eq('massal 1000 (dibatasi)', generateIds({ kind: 'uuid-v4', count: 5000 }).length, 1000);
eq('upper+tanpa hyphen', /^[0-9A-F]{32}$/.test(generateIds({ kind: 'uuid-v4', count: 1, upper: true, noHyphen: true })[0]), true);
eq('kind ulid', generateIds({ kind: 'ulid', count: 3 }).every((x) => x.length === 26), true);
finish();
