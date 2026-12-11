'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';

/** Tombol ikon yang membuka menu kecil (popover). Tutup dengan klik di luar, Esc, atau memanggil close(). */
export default function IconMenu({ icon, label, children, align = 'right', disabled }: {
  icon: ReactNode; label: string; children: (close: () => void) => ReactNode; align?: 'left' | 'right'; disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);
  return (
    <div className="menu-wrap" ref={ref}>
      <button type="button" className="btn" aria-label={label} title={label} aria-haspopup="menu" aria-expanded={open} disabled={disabled} onClick={() => setOpen((v) => !v)}>{icon}</button>
      {open && <div className={`menu-pop ${align}`} role="menu" aria-label={label}>{children(() => setOpen(false))}</div>}
    </div>
  );
}
