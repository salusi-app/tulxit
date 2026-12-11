import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ToolView from '@/components/ToolView';
import { getTool, tools } from '@/tools/registry';

// Static export: semua halaman tool dibuat saat build dari registry.
export const dynamicParams = false;
export const generateStaticParams = () => tools.map((t) => ({ slug: t.slug }));

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const tool = getTool((await params).slug);
  return { title: tool ? `${tool.name} · Tulxit` : 'Tulxit', description: tool?.desc };
}

export default async function ToolPage({ params }: Props) {
  const { slug } = await params;
  if (!getTool(slug)) notFound();
  return <ToolView slug={slug} />;
}
