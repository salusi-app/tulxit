import type { Lang } from '@/lib/context';

const id = {
  cidr: {
    input: 'Alamat IP / CIDR', placeholder: '192.168.1.130/26, 10.0.0.0 255.255.0.0, atau 2001:db8::/32', example: 'Contoh', calc: 'Hasil',
    rows: { cidr: 'Jaringan (CIDR)', ip: 'Alamat', netmask: 'Netmask', wildcard: 'Wildcard', network: 'Alamat jaringan', broadcast: 'Broadcast', first: 'Host pertama', last: 'Host terakhir', total: 'Total alamat', usable: 'Host yang bisa dipakai', ipClass: 'Kelas', scope: 'Jenis', binaryMask: 'Netmask (biner)', expanded: 'Bentuk lengkap', prefix: 'Panjang prefix' },
    scopes: { private: 'Privat (RFC 1918)', loopback: 'Loopback', 'link-local': 'Link-local', cgnat: 'CGNAT (100.64.0.0/10)', multicast: 'Multicast', reserved: 'Dicadangkan', 'this-network': 'Jaringan ini (0.0.0.0/8)', documentation: 'Dokumentasi', public: 'Publik', unspecified: 'Tidak ditentukan (::)', 'unique-local': 'Unique local (fc00::/7)', 'global-unicast': 'Global unicast', } as Record<string, string>,
    split: 'Bagi jadi subnet', newPrefix: 'Prefix baru', splitSummary: (total: number, shown: number) => `${total.toLocaleString('id-ID')} subnet${shown < total ? ` (menampilkan ${shown} pertama)` : ''}`,
    range: 'Rentang IP → CIDR', from: 'IP awal', to: 'IP akhir', rangeOut: 'Blok CIDR',
    contains: 'Cek IP dalam jaringan', ipToCheck: 'IP yang dicek', yes: 'Ada di dalam jaringan ini', no: 'Tidak ada di dalam jaringan ini', copy: 'Salin',
    note: 'IPv4 dihitung dengan bilangan 32-bit, IPv6 dengan BigInt. /31 dan /32 dihitung sesuai RFC 3021 (tanpa alamat jaringan/broadcast).',
  },
  ports: { search: 'Cari port, layanan, atau deskripsi', devOnly: 'Hanya yang sering dipakai developer', colPort: 'Port', colProto: 'Protokol', colService: 'Layanan', colDesc: 'Keterangan', empty: 'Tidak ada yang cocok.', count: (n: number) => `${n} entri`, note: 'Port bawaan hanyalah kebiasaan, bukan jaminan; layanan bisa dipindah ke port lain.' },
};
export type NetworkDict = typeof id;
const en: NetworkDict = {
  cidr: {
    input: 'IP address / CIDR', placeholder: '192.168.1.130/26, 10.0.0.0 255.255.0.0, or 2001:db8::/32', example: 'Example', calc: 'Result',
    rows: { cidr: 'Network (CIDR)', ip: 'Address', netmask: 'Netmask', wildcard: 'Wildcard', network: 'Network address', broadcast: 'Broadcast', first: 'First host', last: 'Last host', total: 'Total addresses', usable: 'Usable hosts', ipClass: 'Class', scope: 'Type', binaryMask: 'Netmask (binary)', expanded: 'Expanded form', prefix: 'Prefix length' },
    scopes: { private: 'Private (RFC 1918)', loopback: 'Loopback', 'link-local': 'Link-local', cgnat: 'CGNAT (100.64.0.0/10)', multicast: 'Multicast', reserved: 'Reserved', 'this-network': 'This network (0.0.0.0/8)', documentation: 'Documentation', public: 'Public', unspecified: 'Unspecified (::)', 'unique-local': 'Unique local (fc00::/7)', 'global-unicast': 'Global unicast' } as Record<string, string>,
    split: 'Split into subnets', newPrefix: 'New prefix', splitSummary: (total: number, shown: number) => `${total.toLocaleString('en-US')} subnets${shown < total ? ` (showing the first ${shown})` : ''}`,
    range: 'IP range → CIDR', from: 'Start IP', to: 'End IP', rangeOut: 'CIDR blocks',
    contains: 'Check IP in network', ipToCheck: 'IP to check', yes: 'Inside this network', no: 'Not inside this network', copy: 'Copy',
    note: 'IPv4 uses 32-bit integers, IPv6 uses BigInt. /31 and /32 follow RFC 3021 (no network/broadcast address).',
  },
  ports: { search: 'Search port, service, or description', devOnly: 'Only commonly used by developers', colPort: 'Port', colProto: 'Protocol', colService: 'Service', colDesc: 'Description', empty: 'Nothing matches.', count: (n: number) => `${n} entries`, note: 'Default ports are only convention, not a guarantee; services can be moved to other ports.' },
};
export const networkDict: Record<Lang, NetworkDict> = { id, en };
