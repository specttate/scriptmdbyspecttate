import type { GasModerator } from './gas-api';

export type Moderator = GasModerator;

export interface Rank {
  level: number;
  label: string;
}

/** Порядок и названия должностей. Повышение доступно до уровня MAX_PROMOTE. */
export const RANKS: Rank[] = [
  { level: 1, label: 'Мл. Модератор' },
  { level: 2, label: 'Модератор' },
  { level: 3, label: 'Ст. Модератор' },
  { level: 4, label: 'Куратор Модерации' },
  { level: 5, label: 'Зам. Гл. Модератора' },
  { level: 6, label: 'Гл. Модератор' },
];

export const MAX_PROMOTE = 5;

export function rankOf(level: number): Rank {
  return RANKS.find((r) => r.level === level) ?? RANKS[0];
}

export function plural(n: number, forms: [string, string, string]): string {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return forms[2];
  if (b > 1 && b < 5) return forms[1];
  if (b === 1) return forms[0];
  return forms[2];
}

export function parseDate(value: string): Date | null {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatDate(value: string): string {
  const d = parseDate(value);
  return d ? d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';
}

export function tenure(value: string): string {
  const d = parseDate(value);
  if (!d) return '—';
  // Календарные дни, как в таблице: дата приходит полночью по UTC, «сегодня» берём у зрителя.
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.max(0, Math.floor((today - d.getTime()) / 86_400_000));
  if (days < 1) return 'меньше суток';
  if (days < 60) return `${days} ${plural(days, ['день', 'дня', 'дней'])}`;
  const months = Math.floor(days / 30.44);
  if (months < 24) return `${months} ${plural(months, ['месяц', 'месяца', 'месяцев'])}`;
  const years = Math.floor(months / 12);
  return `${years} ${plural(years, ['год', 'года', 'лет'])}`;
}

export function avatarHue(nick: string): number {
  let h = 0;
  for (let i = 0; i < nick.length; i++) h = (h * 31 + nick.charCodeAt(i)) % 360;
  return h;
}

/** Копирование работает и внутри iframe, где navigator.clipboard может быть запрещён. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

/** Сегодняшняя дата по местному времени в формате ГГГГ-ММ-ДД. */
export function todayIso(): string {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

/** Полных лет по дате рождения в формате ГГГГ-ММ-ДД. */
export function ageFrom(birthDate: string): number {
  const today = todayIso();
  const years = Number(today.slice(0, 4)) - Number(birthDate.slice(0, 4));
  return today.slice(5) < birthDate.slice(5) ? years - 1 : years;
}
