'use client';
import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { useApp } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';

export default function CopyButton({ text, label }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  const { lang } = useApp();
  const hydrated = useHydrated();
  const l = hydrated ? lang : 'en';
  const effectiveLabel = label ?? (l === 'en' ? 'Copy' : 'Salin');
  const doneLabel = l === 'en' ? 'Copied' : 'Disalin';

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
      setTimeout(() => setDone(false), 1200);
    } catch {
      /* clipboard tidak tersedia (mis. halaman non-HTTPS); pengguna bisa menyalin manual */
    }
  }
  return (
    <button className="link-btn" onClick={copy} aria-label={`${effectiveLabel}: ${text}`}>
      {done ? <Check size={14} /> : <Copy size={14} />} {done ? doneLabel : effectiveLabel}
    </button>
  );
}
