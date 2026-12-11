import { eq, throws } from './check-util';
import { parseEnv, stringifyEnv, parseToml, stringifyToml } from './lib/envtoml';
eq('env dasar', parseEnv('# k\nA=1\nexport B=hello world # c\nC="x y\\nz"\nD=\'lit # no\'\nE=\nF=true\nG="1"', true), { A: 1, B: 'hello world', C: 'x y\nz', D: 'lit # no', E: '', F: true, G: '1' });
eq('env infer off', parseEnv('A=1\nB=true', false), { A: '1', B: 'true' });
eq('env nested __', parseEnv('DB__HOST=h\nDB__PORT=5432\nPLAIN_KEY=1', true), { DB: { HOST: 'h', PORT: 5432 }, PLAIN_KEY: 1 });
eq('env multiline', parseEnv('K="a\nb"\nZ=1', true), { K: 'a\nb', Z: 1 });
throws('env tanpa =', () => parseEnv('ABC'), /baris 1/);
throws('env kunci jelek', () => parseEnv('1A=2'), /tidak sah/);
throws('env kutip terbuka', () => parseEnv('A="x'), /belum ditutup/);
eq('env stringify', stringifyEnv({ server: { port: 8080, host: 'a b' }, list: ['x', 'y'], flag: true, n: null, s: 'p#q', 'my-key': 'v' }), 'SERVER_PORT=8080\nSERVER_HOST="a b"\nLIST_0=x\nLIST_1=y\nFLAG=true\nN=\nS="p#q"\nMY_KEY=v');
throws('env top-level array', () => stringifyEnv([1]), /objek/);
const t = `# komentar
title = "TOML \\"Contoh\\""
count = 1_000
pi = 3.14
hex = 0xFF
on = true
when = 1979-05-27T07:32:00Z
tags = ["a", 'b', 3]
multi = [
  1, # satu
  2,
]
[owner]
name = "Tom"
dob.year = 1979
[database]
ports = [ 8000, 8001 ]
conn = { host = "h", port = 5432 }
[[products]]
name = "Hammer"
[[products]]
name = "Nail"
[products.meta]
k = 1
[servers.alpha]
ip = "10.0.0.1"
str = """
Baris1
Baris2 \\
   gabung"""
lit = '''raw \\n'''
`;
eq('toml parse', parseToml(t), { title: 'TOML "Contoh"', count: 1000, pi: 3.14, hex: 255, on: true, when: '1979-05-27T07:32:00Z', tags: ['a', 'b', 3], multi: [1, 2], owner: { name: 'Tom', dob: { year: 1979 } }, database: { ports: [8000, 8001], conn: { host: 'h', port: 5432 } }, products: [{ name: 'Hammer' }, { name: 'Nail', meta: { k: 1 } }], servers: { alpha: { ip: '10.0.0.1', str: 'Baris1\nBaris2 gabung', lit: 'raw \\n' } } });
const obj = { app: { name: 'Tulxit', port: 8080, tags: ['a', 'b'], on: true, deep: { x: 1.5 } }, items: [{ id: 1 }, { id: 2, sub: { z: 'q' } }], top: 'v', 'k y': 'a"b\n' };
const s = stringifyToml(obj);
eq('toml stringify', s, 'top = "v"\n"k y" = "a\\"b\\n"\n\n[app]\nname = "Tulxit"\nport = 8080\ntags = ["a", "b"]\non = true\n\n[app.deep]\nx = 1.5\n\n[[items]]\nid = 1\n\n[[items]]\nid = 2\n\n[items.sub]\nz = "q"');
eq('toml roundtrip', parseToml(s), { top: 'v', 'k y': 'a"b\n', app: obj.app, items: obj.items });
eq('toml null jadi komentar', stringifyToml({ a: null, b: 1 }), '# a = null (TOML tidak punya null)\nb = 1');
eq('toml tabel kosong', stringifyToml({ a: {} }), '[a]');
throws('toml dobel', () => parseToml('a=1\na=2'), /dua kali/);
throws('toml nilai jelek', () => parseToml('a = abc'), /baris 1/);
throws('toml string terbuka', () => parseToml('a = "x'), /belum ditutup/);
throws('toml sisa karakter', () => parseToml('a = 1 2'), /tidak dikenal/);
throws('toml top-level array', () => stringifyToml([1]), /objek/);
console.log('done');
import { finish } from './check-util'; finish();
