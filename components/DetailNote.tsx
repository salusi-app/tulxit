'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/** Menampilkan catatan milik sebuah tool di sidebar kanan (panel Detail), bukan di area konten. */
export default function DetailNote({ children }: { children: ReactNode }) {
  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => { setHost(document.getElementById('detail-notes')); }, []);
  return host ? createPortal(<p className="detail-note">{children}</p>, host) : null;
}
