import React from 'react';
import {
  Briefcase,
  GraduationCap,
  Music,
  Sparkles,
  Dumbbell,
  BookOpen,
  Tag,
  Heart,
  Code2,
  Wallet,
  Globe,
  Coffee,
  Target,
  Folder,
} from 'lucide-react';
import type { Category, Priority, Recurrence, TaskStatus } from '../types';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string; style?: React.CSSProperties }>> = {
  Briefcase,
  GraduationCap,
  Music,
  Sparkles,
  Dumbbell,
  BookOpen,
  Tag,
  Heart,
  Code2,
  Wallet,
  Globe,
  Coffee,
  Target,
  Folder,
};

export const AVAILABLE_ICON_KEYS = Object.keys(ICON_MAP);

export const ICON_LABELS_TR: Record<string, string> = {
  Briefcase: 'İş Çantası',
  GraduationCap: 'Akademik',
  Music: 'Müzik / Gitar',
  Sparkles: 'Gelişim / Yıldız',
  Dumbbell: 'Spor',
  BookOpen: 'Kitap',
  Tag: 'Etiket',
  Heart: 'Sağlık / Yaşam',
  Code2: 'Yazılım',
  Wallet: 'Finans',
  Globe: 'Dil / Seyahat',
  Coffee: 'Rutin / Hobi',
  Target: 'Hedef',
  Folder: 'Klasör',
};

export const RECURRENCE_LABEL: Record<Recurrence, string> = {
  yok: 'Tekrarsız',
  gunluk: 'Günlük',
  haftalik: 'Haftalık',
  aylik: 'Aylık',
};

export const CategoryIcon: React.FC<{
  icon?: string;
  className?: string;
  style?: React.CSSProperties;
}> = ({ icon, className = 'w-4 h-4', style }) => {
  const Icon = (icon && ICON_MAP[icon]) || Tag;
  return <Icon className={className} style={style} />;
};

export const CategoryBadge: React.FC<{
  category?: Category;
  size?: 'xs' | 'sm';
  className?: string;
}> = ({ category, size = 'xs', className = '' }) => {
  if (!category) return null;
  const pad = size === 'xs' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-medium whitespace-nowrap ${pad} ${className}`}
      style={{
        backgroundColor: `${category.color}1a`,
        color: category.color,
        border: `1px solid ${category.color}33`,
      }}
    >
      <CategoryIcon icon={category.icon} className="w-3 h-3 shrink-0" />
      <span>{category.name}</span>
    </span>
  );
};

export const PRIORITY_META: Record<Priority, { label: string; color: string; bg: string }> = {
  dusuk: {
    label: 'Düşük',
    color: 'text-slate-600 dark:text-slate-400',
    bg: 'bg-slate-100 dark:bg-slate-800',
  },
  orta: {
    label: 'Orta',
    color: 'text-sky-700 dark:text-sky-300',
    bg: 'bg-sky-50 dark:bg-sky-950/60',
  },
  yuksek: {
    label: 'Yüksek',
    color: 'text-amber-700 dark:text-amber-300',
    bg: 'bg-amber-50 dark:bg-amber-950/60',
  },
  kritik: {
    label: 'Kritik',
    color: 'text-rose-700 dark:text-rose-300',
    bg: 'bg-rose-50 dark:bg-rose-950/60',
  },
};

export const STATUS_META: Record<TaskStatus, { label: string; dot: string; badge: string }> = {
  yapilacak: {
    label: 'Yapılacak',
    dot: 'bg-slate-400',
    badge: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  },
  devam: {
    label: 'Devam Ediyor',
    dot: 'bg-indigo-500',
    badge: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300',
  },
  beklemede: {
    label: 'Beklemede',
    dot: 'bg-amber-500',
    badge: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
  },
  tamamlandi: {
    label: 'Tamamlandı',
    dot: 'bg-emerald-500',
    badge: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  },
};
