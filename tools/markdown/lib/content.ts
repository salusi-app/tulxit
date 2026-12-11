// Isi panduan sintaks (cheat sheet) dan template dokumen (ID & EN).
import type { Lang } from '@/lib/store';

export interface Snippet { label: string; code: string; note?: string }
export interface SnippetGroup { title: string; items: Snippet[] }

const cheatSheetId: SnippetGroup[] = [
  { title: 'Teks', items: [
    { label: 'Tebal', code: '**teks tebal**' }, { label: 'Miring', code: '*teks miring*' }, { label: 'Coret (GFM)', code: '~~teks dicoret~~' },
    { label: 'Kode sebaris', code: '`kode`' }, { label: 'Pindah baris', code: 'baris satu  \nbaris dua', note: 'dua spasi di akhir baris' },
  ] },
  { title: 'Judul', items: [
    { label: 'Judul 1', code: '# Judul besar' }, { label: 'Judul 2', code: '## Subjudul' }, { label: 'Judul 3', code: '### Bagian' },
  ] },
  { title: 'Daftar', items: [
    { label: 'Daftar bullet', code: '- satu\n- dua\n  - bersarang' }, { label: 'Daftar bernomor', code: '1. satu\n2. dua\n3. tiga' },
    { label: 'Task list (GFM)', code: '- [x] selesai\n- [ ] belum' },
  ] },
  { title: 'Tautan & gambar', items: [
    { label: 'Tautan', code: '[teks tautan](https://contoh.com)' }, { label: 'Gambar', code: '![alt teks](https://contoh.com/gambar.png)' },
    { label: 'Tautan otomatis', code: '<https://contoh.com>' },
  ] },
  { title: 'Kode', items: [
    { label: 'Blok kode + bahasa', code: '```js\nconsole.log("halo");\n```' }, { label: 'Blok kode Java', code: '```java\npublic class Halo {}\n```' },
  ] },
  { title: 'Tabel & kutipan', items: [
    { label: 'Tabel (GFM)', code: '| Kolom A | Kolom B |\n| --- | :---: |\n| a1 | b1 |\n| a2 | b2 |', note: ':---: untuk rata tengah' },
    { label: 'Kutipan', code: '> kutipan\n> dua baris' }, { label: 'Garis pemisah', code: '---' },
  ] },
  { title: 'Fitur lanjutan', items: [
    { label: 'Catatan kaki', code: 'Kalimat dengan catatan kaki[^1].\n\n[^1]: Isi catatan kaki.' },
    { label: 'Matematika sebaris (KaTeX)', code: '$E = mc^2$' }, { label: 'Matematika blok', code: '$$\n\\int_0^1 x^2\\,dx = \\frac{1}{3}\n$$' },
    { label: 'Diagram Mermaid', code: '```mermaid\nflowchart LR\n  A[Mulai] --> B{Valid?}\n  B -- ya --> C[Simpan]\n  B -- tidak --> D[Tolak]\n```' },
    { label: 'Emoji', code: ':rocket: :white_check_mark: :warning:' }, { label: 'Daftar isi otomatis', code: '[TOC]', note: 'diganti daftar isi dari semua judul' },
    { label: 'Front matter', code: '---\ntitle: Judul Dokumen\ntanggal: 2026-11-19\n---\n' },
  ] },
];

const cheatSheetEn: SnippetGroup[] = [
  { title: 'Text', items: [
    { label: 'Bold', code: '**bold text**' }, { label: 'Italic', code: '*italic text*' }, { label: 'Strikethrough (GFM)', code: '~~strikethrough text~~' },
    { label: 'Inline code', code: '`code`' }, { label: 'Line break', code: 'line one  \nline two', note: 'two spaces at end of line' },
  ] },
  { title: 'Headings', items: [
    { label: 'Heading 1', code: '# Main heading' }, { label: 'Heading 2', code: '## Subheading' }, { label: 'Heading 3', code: '### Section' },
  ] },
  { title: 'Lists', items: [
    { label: 'Bullet list', code: '- one\n- two\n  - nested' }, { label: 'Numbered list', code: '1. one\n2. two\n3. three' },
    { label: 'Task list (GFM)', code: '- [x] completed\n- [ ] pending' },
  ] },
  { title: 'Links & images', items: [
    { label: 'Link', code: '[link text](https://example.com)' }, { label: 'Image', code: '![alt text](https://example.com/image.png)' },
    { label: 'Automatic link', code: '<https://example.com>' },
  ] },
  { title: 'Code', items: [
    { label: 'Code block + language', code: '```js\nconsole.log("hello");\n```' }, { label: 'Java code block', code: '```java\npublic class Hello {}\n```' },
  ] },
  { title: 'Tables & blockquotes', items: [
    { label: 'Table (GFM)', code: '| Column A | Column B |\n| --- | :---: |\n| a1 | b1 |\n| a2 | b2 |', note: ':---: to center align' },
    { label: 'Blockquote', code: '> quote\n> two lines' }, { label: 'Horizontal rule', code: '---' },
  ] },
  { title: 'Advanced features', items: [
    { label: 'Footnote', code: 'Sentence with footnote[^1].\n\n[^1]: Footnote details.' },
    { label: 'Inline math (KaTeX)', code: '$E = mc^2$' }, { label: 'Block math', code: '$$\n\\int_0^1 x^2\\,dx = \\frac{1}{3}\n$$' },
    { label: 'Mermaid diagram', code: '```mermaid\nflowchart LR\n  A[Start] --> B{Valid?}\n  B -- yes --> C[Save]\n  B -- no --> D[Reject]\n```' },
    { label: 'Emoji', code: ':rocket: :white_check_mark: :warning:' }, { label: 'Auto Table of Contents', code: '[TOC]', note: 'replaced with table of contents from all headings' },
    { label: 'Front matter', code: '---\ntitle: Document Title\ndate: 2026-11-19\n---\n' },
  ] },
];

export function getCheatSheet(lang: Lang): SnippetGroup[] {
  return lang === 'en' ? cheatSheetEn : cheatSheetId;
}

export const cheatSheet: SnippetGroup[] = cheatSheetId;

export interface Template { id: string; name: string; desc: string; body: string }

const templatesId: Template[] = [
  { id: 'readme', name: 'README proyek', desc: 'Kerangka README untuk repo.', body: `# Nama Proyek

> Satu kalimat yang menjelaskan proyek ini.

[TOC]

## Fitur

- [x] Fitur utama
- [ ] Fitur berikutnya

## Instalasi

\`\`\`bash
git clone https://github.com/pengguna/nama-proyek.git
cd nama-proyek
npm install
\`\`\`

## Penggunaan

\`\`\`js
import { halo } from 'nama-proyek';
halo('dunia');
\`\`\`

## Konfigurasi

| Variabel | Bawaan | Keterangan |
| --- | --- | --- |
| \`PORT\` | \`3000\` | Port server |

## Kontribusi

Pull request dipersilakan. Buka issue dulu untuk perubahan besar.

## Lisensi

MIT
` },
  { id: 'notulen', name: 'Notulen rapat', desc: 'Catatan rapat dengan keputusan dan tindak lanjut.', body: `---
title: Notulen Rapat
tanggal: 2026-11-19
peserta: Nama A, Nama B, Nama C
---

# Notulen Rapat: Topik Rapat

## Agenda

1. Pembukaan
2. Pembahasan utama
3. Penutup

## Pembahasan

- Poin pertama dan hasil diskusinya.
- Poin kedua.

## Keputusan

- [x] Keputusan yang sudah disepakati
- [ ] Keputusan yang masih menunggu

## Tindak lanjut

| Tugas | Penanggung jawab | Tenggat |
| --- | --- | --- |
| Contoh tugas | Nama A | 2026-11-26 |

## Rapat berikutnya

Tanggal dan tempat rapat berikutnya.
` },
  { id: 'prd', name: 'PRD singkat', desc: 'Product Requirements Document ringkas.', body: `---
title: PRD Nama Produk
status: Draft
versi: 0.1
---

# PRD: Nama Produk

[TOC]

## Ringkasan

Satu paragraf: masalah apa yang diselesaikan dan untuk siapa.

## Tujuan dan bukan tujuan

**Tujuan**

- Tujuan terukur pertama
- Tujuan kedua

**Bukan tujuan**

- Hal yang sengaja tidak dikerjakan di versi ini

## Pengguna

Siapa pemakai utama dan konteks pemakaiannya.

## Kebutuhan fungsional

| ID | Kebutuhan | Prioritas |
| --- | --- | --- |
| F-01 | Pengguna dapat ... | P0 |
| F-02 | Sistem menampilkan ... | P1 |

## Kebutuhan non-fungsional

- Performa: halaman termuat < 2 detik
- Keamanan: data tidak keluar dari perangkat

## Alur utama

\`\`\`mermaid
flowchart TD
  A[Pengguna membuka aplikasi] --> B[Memilih fitur]
  B --> C[Mendapat hasil]
\`\`\`

## Risiko

- Risiko dan cara mitigasinya

## Pertanyaan terbuka

- [ ] Pertanyaan yang belum terjawab
` },
];

const templatesEn: Template[] = [
  { id: 'readme', name: 'Project README', desc: 'README template for a repository.', body: `# Project Name

> A short sentence describing what this project does.

[TOC]

## Features

- [x] Core feature
- [ ] Upcoming feature

## Installation

\`\`\`bash
git clone https://github.com/user/project-name.git
cd project-name
npm install
\`\`\`

## Usage

\`\`\`js
import { hello } from 'project-name';
hello('world');
\`\`\`

## Configuration

| Variable | Default | Description |
| --- | --- | --- |
| \`PORT\` | \`3000\` | Server port |

## Contributing

Pull requests are welcome. For major changes, please open an issue first.

## License

MIT
` },
  { id: 'notulen', name: 'Meeting notes', desc: 'Meeting minutes with decisions and action items.', body: `---
title: Meeting Notes
date: 2026-11-19
attendees: Person A, Person B, Person C
---

# Meeting Notes: Topic Discussion

## Agenda

1. Opening
2. Key discussion
3. Closing

## Discussion

- First point and discussion outcome.
- Second point.

## Decisions

- [x] Agreed decision
- [ ] Pending decision

## Action items

| Task | Assignee | Due date |
| --- | --- | --- |
| Sample task | Person A | 2026-11-26 |

## Next meeting

Date and time for the next meeting.
` },
  { id: 'prd', name: 'Concise PRD', desc: 'Brief Product Requirements Document template.', body: `---
title: PRD Product Name
status: Draft
version: 0.1
---

# PRD: Product Name

[TOC]

## Overview

One paragraph: what problem is being solved and for whom.

## Goals & Non-goals

**Goals**

- First measurable goal
- Second goal

**Non-goals**

- Items explicitly out of scope for this version

## Target Users

Primary users and their usage context.

## Functional Requirements

| ID | Requirement | Priority |
| --- | --- | --- |
| F-01 | User can ... | P0 |
| F-02 | System displays ... | P1 |

## Non-functional Requirements

- Performance: page loads in < 2 seconds
- Security: data never leaves the client device

## User Flow

\`\`\`mermaid
flowchart TD
  A[User opens application] --> B[Selects feature]
  B --> C[Receives output]
\`\`\`

## Risks & Mitigations

- Risk and corresponding mitigation strategy

## Open Questions

- [ ] Unresolved questions
` },
];

export function getTemplates(lang: Lang): Template[] {
  return lang === 'en' ? templatesEn : templatesId;
}

export const templates: Template[] = templatesId;

