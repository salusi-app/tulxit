import { Braces, Calculator, Database, Camera, Clock, Dices, FileJson, FileText, GitBranch, GitCompare, GitMerge, Image as ImageIcon, ImagePlus, Link as LinkIcon, Lock, Paintbrush, Palette, Pencil, QrCode, Regex, ScanText, Send, Shapes, StickyNote, Tags, Terminal, Workflow, Wrench } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

const map: Record<string, LucideIcon> = {
  Braces, Camera, Clock, Dices, FileJson, FileText, GitBranch, GitCompare, GitMerge, Image: ImageIcon, Link: LinkIcon, Lock, Palette, Pencil, QrCode, Regex, ScanText, Send, StickyNote, Terminal, Workflow, Calculator, ImagePlus, Paintbrush, Shapes, Tags,
};

export function ToolIcon({ name, size = 18 }: { name: string; size?: number }) {
  const Icon = map[name] ?? Wrench;
  return <Icon size={size} aria-hidden />;
}
