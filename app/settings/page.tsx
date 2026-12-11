import type { Metadata } from 'next';
import SettingsView from '@/components/SettingsView';

export const metadata: Metadata = { title: 'Pengaturan · Tulxit', description: 'Tema, bahasa, serta ekspor, impor, dan hapus semua data lokal.' };

export default function SettingsPage() {
  return <SettingsView />;
}
