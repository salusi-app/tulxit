'use client';
import { useEffect, useState } from 'react';

// Data dari localStorage baru tersedia setelah mount; pakai ini agar tidak terjadi hydration mismatch.
export function useHydrated() {
  const [ok, setOk] = useState(false);
  useEffect(() => setOk(true), []);
  return ok;
}
