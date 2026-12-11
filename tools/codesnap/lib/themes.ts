// Tema warna terinspirasi tema editor populer (nilai warna mendekati, bukan salinan resmi).
import type { TokType } from './highlight';
export interface CsTheme { id: string; name: string; dark: boolean; bg: string; fg: string; c: Record<Exclude<TokType, 'text'>, string> }
const T = (id: string, name: string, dark: boolean, bg: string, fg: string, comment: string, string: string, number: string, keyword: string, type: string, fn: string, prop: string, tag: string, op: string, v: string): CsTheme =>
  ({ id, name, dark, bg, fg, c: { comment, string, number, keyword, type, fn, prop, tag, op, punct: fg, var: v } });
export const THEMES: CsTheme[] = [
  T('one-dark', 'One Dark', true, '#282c34', '#abb2bf', '#5c6370', '#98c379', '#d19a66', '#c678dd', '#e5c07b', '#61afef', '#e06c75', '#e06c75', '#56b6c2', '#e06c75'),
  T('github-light', 'GitHub Light', false, '#ffffff', '#24292f', '#6e7781', '#0a3069', '#0550ae', '#cf222e', '#953800', '#8250df', '#0550ae', '#116329', '#cf222e', '#953800'),
  T('github-dark', 'GitHub Dark', true, '#0d1117', '#c9d1d9', '#8b949e', '#a5d6ff', '#79c0ff', '#ff7b72', '#ffa657', '#d2a8ff', '#79c0ff', '#7ee787', '#ff7b72', '#ffa657'),
  T('dracula', 'Dracula', true, '#282a36', '#f8f8f2', '#6272a4', '#f1fa8c', '#bd93f9', '#ff79c6', '#8be9fd', '#50fa7b', '#ffb86c', '#ff79c6', '#ff79c6', '#f8f8f2'),
  T('monokai', 'Monokai', true, '#272822', '#f8f8f2', '#75715e', '#e6db74', '#ae81ff', '#f92672', '#66d9ef', '#a6e22e', '#fd971f', '#f92672', '#f92672', '#fd971f'),
  T('nord', 'Nord', true, '#2e3440', '#d8dee9', '#616e88', '#a3be8c', '#b48ead', '#81a1c1', '#8fbcbb', '#88c0d0', '#d8dee9', '#81a1c1', '#81a1c1', '#d8dee9'),
  T('solarized-dark', 'Solarized Dark', true, '#002b36', '#839496', '#586e75', '#2aa198', '#d33682', '#859900', '#b58900', '#268bd2', '#268bd2', '#268bd2', '#859900', '#cb4b16'),
  T('solarized-light', 'Solarized Light', false, '#fdf6e3', '#657b83', '#93a1a1', '#2aa198', '#d33682', '#859900', '#b58900', '#268bd2', '#268bd2', '#268bd2', '#859900', '#cb4b16'),
  T('tokyo-night', 'Tokyo Night', true, '#1a1b26', '#a9b1d6', '#565f89', '#9ece6a', '#ff9e64', '#bb9af7', '#2ac3de', '#7aa2f7', '#73daca', '#f7768e', '#89ddff', '#c0caf5'),
  T('catppuccin-mocha', 'Catppuccin Mocha', true, '#1e1e2e', '#cdd6f4', '#6c7086', '#a6e3a1', '#fab387', '#cba6f7', '#f9e2af', '#89b4fa', '#89dceb', '#f38ba8', '#94e2d5', '#f5e0dc'),
  T('gruvbox-dark', 'Gruvbox Dark', true, '#282828', '#ebdbb2', '#928374', '#b8bb26', '#d3869b', '#fb4934', '#fabd2f', '#b8bb26', '#83a598', '#fb4934', '#8ec07c', '#83a598'),
  T('night-owl', 'Night Owl', true, '#011627', '#d6deeb', '#637777', '#ecc48d', '#f78c6c', '#c792ea', '#ffcb8b', '#82aaff', '#7fdbca', '#7fdbca', '#c792ea', '#addb67'),
  T('material-ocean', 'Material Ocean', true, '#0f111a', '#8f93a2', '#464b5d', '#c3e88d', '#f78c6c', '#c792ea', '#ffcb6b', '#82aaff', '#f07178', '#f07178', '#89ddff', '#f07178'),
  T('vitesse-light', 'Vitesse Light', false, '#ffffff', '#393a34', '#a0ada0', '#b56959', '#2f798a', '#1e754f', '#2e8f82', '#59873a', '#b07d48', '#1e754f', '#999999', '#b07d48'),
];
export const getTheme = (id: string) => THEMES.find((t) => t.id === id) ?? THEMES[0];

export const BACKGROUNDS: { id: string; name: string; a: string; b: string }[] = [
  { id: 'sunset', name: 'Sunset', a: '#ff9a8b', b: '#6a5acd' }, { id: 'ocean', name: 'Ocean', a: '#36d1dc', b: '#5b86e5' },
  { id: 'forest', name: 'Forest', a: '#56ab2f', b: '#0f5132' }, { id: 'candy', name: 'Candy', a: '#f093fb', b: '#f5576c' },
  { id: 'midnight', name: 'Midnight', a: '#232526', b: '#414345' }, { id: 'peach', name: 'Peach', a: '#ffecd2', b: '#fcb69f' },
  { id: 'aurora', name: 'Aurora', a: '#00c6ff', b: '#7f00ff' }, { id: 'slate', name: 'Slate', a: '#cfd9df', b: '#e2ebf0' },
];
