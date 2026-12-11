// Pencarian topik Git (AND antar kata, berperingkat) dan pengisian placeholder pada perintah. Murni, tanpa dependensi.
import type { Entry, GroupId } from './types';

export type Lang = 'id' | 'en';

/** Perintah populer untuk strip "perintah cepat". Setiap baris harus identik dengan perintah di salah satu entri (diuji). */
export const QUICK_COMMANDS: string[] = [
  'git status',
  'git add .',
  'git commit -m "<commit-message>"',
  'git push',
  'git pull',
  'git switch -c <new-branch-name>',
  'git merge <branch-name>',
  'git log --oneline',
  'git diff',
  'git stash pop',
];

const norm = (s: string) => s.toLowerCase();
const wordStart = (hay: string, t: string) => hay.startsWith(t) || hay.includes(` ${t}`) || hay.includes(`-${t}`);

/** Cari entri. Setiap kata harus cocok di suatu tempat; skor lebih tinggi untuk judul dan kata kunci. Tanpa kata = semua entri sesuai urutan asli. */
export function searchEntries(entries: Entry[], query: string, groupLabel: (g: GroupId) => string): Entry[] {
  let tokens = norm(query).split(/\s+/).filter(Boolean);
  if (tokens.length > 1) tokens = tokens.filter((t) => t !== 'git');
  if (!tokens.length) return entries;
  const scored: { e: Entry; score: number; i: number }[] = [];
  entries.forEach((e, i) => {
    const title = norm(`${e.q.id} ${e.q.en}`), kw = norm(e.keywords.join(' ')), sum = norm(`${e.summary.id} ${e.summary.en}`);
    const cmd = norm(e.sections.flatMap((s) => s.steps.map((st) => `${st.cmd ?? ''}\n${st.code ?? ''}`)).join('\n')), grp = norm(groupLabel(e.group));
    let score = 0;
    for (const t of tokens) {
      let s = 0;
      if (title.includes(t)) s += wordStart(title, t) ? 4 : 3;
      if (kw.includes(t)) s += wordStart(kw, t) ? 4 : 3;
      if (cmd.includes(t)) s += 2;
      if (sum.includes(t)) s += 1;
      if (grp.includes(t)) s += 1;
      if (!s) return;
      score += s;
    }
    scored.push({ e, score, i });
  });
  return scored.sort((a, b) => b.score - a.score || a.i - b.i).map((x) => x.e);
}

export const placeholdersOf = (entry: Entry): string[] =>
  [...new Set(entry.sections.flatMap((s) => s.steps.flatMap((st) => [...`${st.cmd ?? ''}\n${st.code ?? ''}`.matchAll(/<([a-z-]+)>/g)].map((m) => m[1]))))];

export interface Segment { text: string; kind: 'plain' | 'ph' | 'val' }
const SAFE = /^[A-Za-z0-9_@%+=:,./~^-]+$/;
const dq = (v: string) => v.replace(/[\\"$`]/g, '\\$&');
const sq = (v: string) => `'${v.replace(/'/g, `'\\''`)}'`;

/** Pecah perintah menjadi bagian biasa, placeholder yang belum diisi, dan nilai yang sudah diisi (dengan kutipan shell yang benar). */
export function segments(cmd: string, vars: Record<string, string>): Segment[] {
  const out: Segment[] = [];
  let last = 0;
  for (const m of cmd.matchAll(/<([a-z-]+)>/g)) {
    const at = m.index ?? 0;
    if (at > last) out.push({ text: cmd.slice(last, at), kind: 'plain' });
    const raw = (vars[m[1]] ?? '').trim().replace(/[\r\n]+/g, ' ');
    if (!raw) out.push({ text: m[0], kind: 'ph' });
    else {
      const quoted = cmd[at - 1] === '"' && cmd[at + m[0].length] === '"';
      out.push({ text: quoted ? dq(raw) : SAFE.test(raw) ? raw : sq(raw), kind: 'val' });
    }
    last = at + m[0].length;
  }
  if (last < cmd.length) out.push({ text: cmd.slice(last), kind: 'plain' });
  return out;
}
export const fillCommand = (cmd: string, vars: Record<string, string>) => segments(cmd, vars).map((s) => s.text).join('');
export const fillCommands = (cmds: string, vars: Record<string, string>) => cmds.split('\n').map((c) => fillCommand(c, vars)).join('\n');
