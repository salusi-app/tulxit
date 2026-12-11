'use client';
import { useState } from 'react';
import { copyText } from './ui';

const LIMIT = 200;

function Leaf({ v }: { v: unknown }) {
  const cls = typeof v === 'string' ? 'jt-str' : typeof v === 'number' ? 'jt-num' : typeof v === 'boolean' ? 'jt-bool' : 'jt-null';
  return <span className={cls}>{JSON.stringify(v)}</span>;
}

function TreeNode({ name, value, path, depth }: { name: string; value: unknown; path: string; depth: number }) {
  const [all, setAll] = useState(false);
  const isArr = Array.isArray(value);
  const isObj = !!value && typeof value === 'object';
  const label = (
    <button type="button" className="jt-key" title={`Salin path ${path}`} onClick={() => copyText(path)}>{name}</button>
  );
  if (!isObj) return <div className="jt-row">{label}: <Leaf v={value} /></div>;
  const entries: [string, unknown][] = isArr ? (value as unknown[]).map((x, i) => [String(i), x]) : Object.entries(value as Record<string, unknown>);
  const shown = all ? entries : entries.slice(0, LIMIT);
  return (
    <details open={depth < 2} className="jt-node">
      <summary>{label} <span className="text-mut">{isArr ? `[${entries.length}]` : `{${entries.length}}`}</span></summary>
      <div className="jt-children">
        {shown.map(([k, v]) => <TreeNode key={k} name={k} value={v} depth={depth + 1} path={isArr ? `${path}[${k}]` : `${path}['${k}']`} />)}
        {entries.length > shown.length && <button type="button" className="link-btn" onClick={() => setAll(true)}>Tampilkan {entries.length - shown.length} lagi</button>}
      </div>
    </details>
  );
}

export default function JsonTree({ value }: { value: unknown }) {
  return <div className="jt-root" role="tree"><TreeNode name="$" value={value} path="$" depth={0} /></div>;
}
