import { parseDate, type Moderator } from './lib';

// Сроки по текущей должности: fast — при высоком активе, slow — при обычном. Для Ст. Модератора только минимум.
const TERMS: Record<number, { fast: number; slow?: number }> = {
  1: { fast: 5, slow: 7 },
  2: { fast: 10, slow: 15 },
  3: { fast: 15 },
};

function daysInRank(mod: Moderator): number | null {
  const d = parseDate(mod.updated_at) ?? parseDate(mod.created_at);
  if (!d) return null;
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.max(0, Math.floor((today - Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())) / 864e5));
}

export function PromoProgress({ mod, compact = false }: { mod: Moderator; compact?: boolean }) {
  const term = TERMS[mod.position];
  const days = daysInRank(mod);
  if (!term || days === null) return null;
  const { fast, slow } = term;
  const max = slow ?? fast;
  const left = fast - days;

  const state = slow === undefined
    ? { color: left > 0 ? 'text-muted' : 'text-lead', text: left > 0 ? `до мин. срока ${left} дн.` : 'мин. срок пройден' }
    : days >= slow ? { color: 'text-ok', text: 'пора повышать' }
    : left <= 0 ? { color: 'text-accent', text: `можно при высоком активе · иначе ${slow - days} дн.` }
    : { color: 'text-muted', text: `до повышения ${left} / ${slow - days} дн.` };

  return (
    <span className={`block ${compact ? 'mt-3' : 'mt-3 border border-line p-3'}`}>
      {!compact && (
        <span className="mb-2 flex justify-between text-xs text-soft">
          <span>{slow === undefined ? 'Минимальный срок' : 'До повышения'}</span>
          <span>{days} дн. на должности</span>
        </span>
      )}
      {/* один квадрат — один день */}
      <span className="flex gap-[2px]" aria-hidden="true">
        {Array.from({ length: max }, (_, i) => (
          <span key={i} className={`flex-1 ${compact ? 'h-1.5' : 'h-3'} ${
            i < days ? (i < fast ? 'bg-accent' : 'bg-ok') : i < fast ? 'bg-line' : 'bg-line/40'}`} />
        ))}
      </span>
      <span className={`mt-1.5 block text-xs ${state.color}`}>{state.text}</span>
      {!compact && slow !== undefined && (
        <span className="mt-1 block text-xs text-soft">{fast} дн. при высоком активе · {slow} дн. при обычном активе</span>
      )}
    </span>
  );
}
