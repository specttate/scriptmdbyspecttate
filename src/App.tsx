import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown, ArrowUp, ArrowUpRight, Check, ChevronRight, Copy, Plus, RefreshCw,
  Search, TriangleAlert, UserMinus, Users, X, WifiOff,
} from 'lucide-react';
import { gasApi, GasBridgeError } from './gas-api';
import {
  MAX_PROMOTE, RANKS, todayIso, ageFrom, avatarHue, copyText, formatDate, parseDate, plural, rankOf, tenure, type Moderator,
} from './lib';
import { useExit } from './motion';
import { PromoProgress } from './PromoProgress';
import {
  rankColor, Avatar, Button, FOCUS, Field, INPUT, Modal, Pips, RankTag, Toasts, type Toast,
} from './ui';

type SortKey = 'rank' | 'name' | 'date';

const SORTS: { key: SortKey; label: string }[] = [
  { key: 'rank', label: 'По должности' },
  { key: 'name', label: 'По нику' },
  { key: 'date', label: 'Сначала новые' },
];

/* ───────────────────────── Назначение ───────────────────────── */

// В таблице возраст записан как «18 | 04.05.2008».
const toRu = (iso: string) => iso.split('-').reverse().join('.');
const toIso = (ru: string) => {
  const m = ru.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : '';
};

function AssignModal({
  existing, onClose, onDone, notify,
}: {
  existing: Moderator[];
  onClose: () => void;
  onDone: (nick: string) => Promise<void>;
  notify: (t: Omit<Toast, 'id'>) => void;
}) {
  const [f, setF] = useState({
    nickName: '', discord: '', discordId: '', vk: '', forum: '', tg: '', timezone: '', age: '', birth: '',
  });
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (v: string) => {
    setF((p) => ({ ...p, [k]: v }));
    if (k === 'nickName') setServerError(null);
  };

  const nick = f.nickName.trim();
  const taken = existing.some((m) => m.nick_name.toLowerCase() === nick.toLowerCase());
  const nickError = serverError ?? (taken ? 'Модератор с таким ником уже есть в команде' : null);
  const idError = f.discordId.trim() && !/^\d{15,22}$/.test(f.discordId.trim())
    ? 'Discord ID — это 17–19 цифр' : null;
  const age = f.age.trim();
  const ageError = age && !/^\d{1,2}$/.test(age) ? 'Укажите возраст числом'
    : f.birth && !age ? 'Укажите и возраст' : null;
  const today = todayIso();
  const setBirth = (v: string) => {
    const years = v && v <= today ? ageFrom(v) : -1;
    setF((p) => ({ ...p, birth: v, age: years >= 0 && years <= 99 ? String(years) : p.age }));
  };
  const birthError = f.birth && (f.birth > today || ageFrom(f.birth) > 99) ? 'Проверьте дату рождения' : null;
  const canSubmit = !!nick && !nickError && !idError && !ageError && !birthError && !busy;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setBusy(true);
    try {
      await gasApi.assign({
        nickName: nick, vk: f.vk.trim(), forum: f.forum.trim(), tg: f.tg.trim(),
        discord: f.discord.trim(), discordId: f.discordId.trim(),
        timezone: f.timezone.trim(), age: f.birth ? `${age} | ${toRu(f.birth)}` : age, birthDate: f.birth,
      });
    } catch (err) {
      const e2 = err as Error & { code?: string };
      if (e2.code === 'DUPLICATE') setServerError('Модератор с таким ником уже есть в команде');
      else notify({ type: 'error', title: 'Не удалось назначить', message: e2.message });
      setBusy(false);
      return;
    }
    notify({ type: 'success', title: 'Модератор назначен', message: `${nick} — Мл. Модератор` });
    await onDone(nick);
    onClose();
  }

  return (
    <Modal title="Новый модератор" subtitle="Назначается на должность «Мл. Модератор»" onClose={onClose} width="max-w-xl">
      <form onSubmit={submit}>
        <div className="space-y-6 px-5 py-5 sm:px-6">
          <Field label="Ник" required autoFocus value={f.nickName} onChange={set('nickName')} placeholder="Например, Ivan_Petrov" error={nickError} />

          <fieldset className="space-y-4">
            <legend className="mb-3 text-xs font-semibold uppercase tracking-[0.08em] text-soft">Связь</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Discord" value={f.discord} onChange={set('discord')} placeholder="username" />
              <Field label="Discord ID" mono inputMode="numeric" value={f.discordId} onChange={set('discordId')} placeholder="18 цифр" error={idError} />
              <Field label="Telegram" value={f.tg} onChange={set('tg')} placeholder="@username" />
              <Field label="ВК" value={f.vk} onChange={set('vk')} placeholder="Ссылка или ID" />
              <div className="sm:col-span-2">
                <Field label="Форум" value={f.forum} onChange={set('forum')} placeholder="Ссылка или ID" />
              </div>
            </div>
          </fieldset>

          <fieldset className="space-y-4">
            <legend className="mb-3 text-xs font-semibold uppercase tracking-[0.08em] text-soft">О человеке</legend>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Часовой пояс" value={f.timezone} onChange={set('timezone')} placeholder="МСК, МСК+2…" />
              <Field label="Возраст" inputMode="numeric" value={f.age} onChange={set('age')} placeholder="17" error={ageError} />
              <Field label="Дата рождения" type="date" max={today} value={f.birth} onChange={setBirth} error={birthError} />
            </div>
          </fieldset>
        </div>
        <footer className="flex items-center justify-end gap-2 border-t border-line bg-app/40 px-5 py-4 sm:px-6">
          <Button variant="ghost" onClick={onClose}>Отмена</Button>
          <Button type="submit" variant="primary" disabled={!canSubmit}>
            <Plus size={16} />{busy ? 'Назначаем…' : 'Назначить'}
          </Button>
        </footer>
      </form>
    </Modal>
  );
}

/* ───────────────────────── Редактирование ───────────────────────── */

function EditModal({
  mod, existing, onClose, onDone, notify,
}: {
  mod: Moderator;
  existing: Moderator[];
  onClose: () => void;
  onDone: (nick: string) => Promise<void>;
  notify: (t: Omit<Toast, 'id'>) => void;
}) {
  // Пустые ссылки таблица хранит как подписи «VK» и «Forum».
  const [f, setF] = useState({
    nickName: mod.nick_name, discord: mod.discord, discordId: mod.discord_id,
    vk: mod.vk === 'VK' ? '' : mod.vk, forum: mod.forum === 'Forum' ? '' : mod.forum,
    tg: mod.tg, timezone: mod.timezone,
    age: mod.age.split('|')[0].trim(), birth: toIso((mod.age.split('|')[1] ?? '').trim()),
  });
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));

  const nick = f.nickName.trim();
  const taken = existing.some((m) => m.id !== mod.id && m.nick_name.toLowerCase() === nick.toLowerCase());
  const nickError = taken ? 'Модератор с таким ником уже есть в команде' : null;
  const id = f.discordId.trim();
  // Старое некорректное значение не мешает править другие поля.
  const idError = id && id !== mod.discord_id && !/^\d{15,22}$/.test(id) ? 'Discord ID — это 17–19 цифр' : null;
  const age = f.age.trim();
  // Нетронутое значение сохраняется как есть, даже если записано иначе (например, только год).
  const [oldAge, oldSecond = ''] = mod.age.split('|').map((v) => v.trim());
  const oldBirth = toIso(oldSecond);
  const ageChanged = age !== oldAge || f.birth !== oldBirth;
  const second = f.birth ? toRu(f.birth) : oldBirth ? '' : oldSecond;
  const ageError = !ageChanged ? null
    : age && !/^\d{1,2}$/.test(age) ? 'Укажите возраст числом'
    : second && !age ? 'Укажите и возраст' : null;
  const today = todayIso();
  const setBirth = (v: string) => {
    const years = v && v <= today ? ageFrom(v) : -1;
    setF((p) => ({ ...p, birth: v, age: years >= 0 && years <= 99 ? String(years) : p.age }));
  };
  const birthError = f.birth && f.birth !== oldBirth && (f.birth > today || ageFrom(f.birth) > 99)
    ? 'Проверьте дату рождения' : null;
  const canSubmit = !!nick && !nickError && !idError && !ageError && !birthError && !busy;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setBusy(true);
    try {
      const { discord, discordId, vk, forum, tg, timezone } = f;
      const joined = ageChanged ? (second ? `${age} | ${second}` : age) : mod.age;
      await gasApi.update({ discord, discordId, vk, forum, tg, timezone, age: joined, nickName: nick, originalNick: mod.nick_name });
    } catch (err) {
      notify({ type: 'error', title: 'Не удалось сохранить', message: (err as Error).message });
      setBusy(false);
      return;
    }
    notify({ type: 'success', title: 'Данные сохранены', message: nick });
    await onDone(nick);
    onClose();
  }

  return (
    <Modal title="Редактирование" subtitle={mod.nick_name} onClose={onClose} width="max-w-xl">
      <form onSubmit={submit}>
        <div className="grid gap-4 px-5 py-5 sm:grid-cols-2 sm:px-6">
          <Field label="Ник" required autoFocus value={f.nickName} onChange={set('nickName')} error={nickError} />
          <Field label="Discord" value={f.discord} onChange={set('discord')} />
          <Field label="Discord ID" mono inputMode="numeric" value={f.discordId} onChange={set('discordId')} error={idError} />
          <Field label="Telegram" value={f.tg} onChange={set('tg')} />
          <Field label="ВК" value={f.vk} onChange={set('vk')} />
          <Field label="Форум" value={f.forum} onChange={set('forum')} />
          <Field label="Часовой пояс" value={f.timezone} onChange={set('timezone')} />
          <Field label="Возраст" inputMode="numeric" value={f.age} onChange={set('age')} error={ageError} />
          <Field label="Дата рождения" type="date" max={today} value={f.birth} onChange={setBirth} error={birthError} />
        </div>
        <footer className="flex items-center justify-end gap-2 border-t border-line bg-app/40 px-5 py-4 sm:px-6">
          <Button variant="ghost" onClick={onClose}>Отмена</Button>
          <Button type="submit" variant="primary" disabled={!canSubmit}>
            <Check size={16} />{busy ? 'Сохраняем…' : 'Сохранить'}
          </Button>
        </footer>
      </form>
    </Modal>
  );
}

/* ───────────────────────── Снятие ───────────────────────── */

const REASON_PRESETS = ['ПСЖ', 'Неактив', 'Нарушение правил', 'Неадекватное поведение', 'Потеря доверия'];

function DismissModal({
  mod, onClose, onDone, notify,
}: {
  mod: Moderator;
  onClose: () => void;
  onDone: () => Promise<void>;
  notify: (t: Omit<Toast, 'id'>) => void;
}) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  async function confirm() {
    if (!reason.trim()) return;
    setBusy(true);
    try {
      await gasApi.dismiss(mod.nick_name, reason.trim());
    } catch (err) {
      notify({ type: 'error', title: 'Не удалось снять', message: (err as Error).message });
      setBusy(false);
      return;
    }
    notify({ type: 'success', title: 'Модератор снят', message: `${mod.nick_name} перенесён в архив.` });
    await onDone();
    onClose();
  }

  return (
    <Modal title={`Снять ${mod.nick_name}?`} subtitle="Запись будет перенесена в архив" onClose={onClose}>
      <div className="space-y-5 px-5 py-5 sm:px-6">
        <div className="flex items-center gap-3 rounded-lg border border-line bg-app/50 p-3">
          <Avatar nick={mod.nick_name} />
          <div className="min-w-0">
            <p className="truncate font-medium">{mod.nick_name}</p>
            <p className="text-[13px] text-muted">{rankOf(mod.position).label}</p>
          </div>
        </div>

        <div>
          <label htmlFor="reason" className="mb-1.5 block text-[13px] font-medium text-muted">
            Причина<span className="ml-0.5 text-danger">*</span>
          </label>
          <div className="mb-2 flex flex-wrap gap-1.5">
            {REASON_PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setReason(p)}
                className={`rounded-full border px-2.5 py-1 text-xs transition-colors ${FOCUS} ${reason === p ? 'border-danger/50 bg-danger/10 text-danger' : 'border-line text-muted hover:border-line-strong hover:text-content'}`}
              >
                {p}
              </button>
            ))}
          </div>
          <textarea
            id="reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            autoFocus
            placeholder="Опишите причину своими словами или выберите вариант выше"
            className={`${INPUT} resize-none focus:border-danger/60`}
          />
        </div>

        <div className="flex gap-2.5 rounded-lg border border-danger/25 bg-danger/[0.07] px-3.5 py-3 text-[13px] text-muted">
          <TriangleAlert size={16} className="mt-0.5 shrink-0 text-danger" />
          <span>Действие нельзя отменить из панели — вернуть человека можно только новым назначением.</span>
        </div>
      </div>
      <footer className="flex items-center justify-end gap-2 border-t border-line bg-app/40 px-5 py-4 sm:px-6">
        <Button variant="ghost" onClick={onClose}>Отмена</Button>
        <Button variant="danger" onClick={confirm} disabled={!reason.trim() || busy}>
          <UserMinus size={16} />{busy ? 'Снимаем…' : 'Снять с должности'}
        </Button>
      </footer>
    </Modal>
  );
}

/* ───────────────────────── Профиль ───────────────────────── */

function ContactRow({ label, value, mono, notify }: {
  label: string; value: string; mono?: boolean; notify: (t: Omit<Toast, 'id'>) => void;
}) {
  const [done, setDone] = useState(false);
  const isLink = /^https?:\/\//i.test(value);

  async function copy() {
    if (await copyText(value)) {
      setDone(true);
      setTimeout(() => setDone(false), 1400);
    } else {
      notify({ type: 'error', title: 'Не удалось скопировать' });
    }
  }

  return (
    <div className="group flex items-center gap-3 py-2">
      <span className="w-[88px] shrink-0 text-[13px] text-soft">{label}</span>
      {isLink ? (
        <a href={value} target="_blank" rel="noreferrer" className={`flex min-w-0 flex-1 items-center gap-1 truncate text-sm text-content underline decoration-line-strong underline-offset-2 hover:decoration-accent ${FOCUS}`}>
          <span className="truncate">{value.replace(/^https?:\/\//i, '')}</span>
          <ArrowUpRight size={13} className="shrink-0 text-soft" />
        </a>
      ) : (
        <span className={`min-w-0 flex-1 truncate text-sm ${mono ? 'font-mono text-[13px]' : ''}`} title={value}>{value}</span>
      )}
      <button
        onClick={copy}
        aria-label={`Скопировать: ${label}`}
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-soft sm:h-8 sm:w-8 transition-colors hover:bg-raised hover:text-content ${FOCUS}`}
      >
        {done ? <Check size={14} className="text-ok" /> : <Copy size={14} />}
      </button>
    </div>
  );
}

function Ladder({ current, target }: { current: number; target: number | null }) {
  return (
    <ol className="relative space-y-0.5">
      {[...RANKS].reverse().map((r) => {
        const isCurrent = r.level === current;
        const isTarget = r.level === target;
        return (
          <li
            key={r.level}
            className={`flex items-center gap-3 rounded-md px-2.5 py-1.5 text-sm transition-colors ${
              isTarget ? 'bg-accent/15 text-content ring-1 ring-accent/40'
              : isCurrent ? 'bg-raised text-content' : 'text-soft'
            }`}
          >
            <span className="w-4 text-center font-mono text-xs tabular-nums">{r.level}</span>
            <span className="flex-1">{r.label}</span>
            {isCurrent && <span className="text-xs text-muted">сейчас</span>}
            {isTarget && <span className="text-xs text-accent">будет</span>}
          </li>
        );
      })}
    </ol>
  );
}

function Profile({ mod, onClose, onChange, onEdit, onDismiss, notify }: {
  mod: Moderator;
  onClose: () => void;
  onChange: (mod: Moderator, dir: 1 | -1) => Promise<boolean>;
  onEdit: () => void;
  onDismiss: () => void;
  notify: (t: Omit<Toast, 'id'>) => void;
}) {
  const [pending, setPending] = useState<1 | -1 | null>(null);
  const [busy, setBusy] = useState(false);

  const canUp = mod.position < MAX_PROMOTE;
  const canDown = mod.position > 1;
  const target = pending ? mod.position + pending : null;

  async function run() {
    if (!pending) return;
    setBusy(true);
    const ok = await onChange(mod, pending);
    setBusy(false);
    if (ok) setPending(null);
  }

  const contacts: [string, string, boolean?][] = [
    ['Discord', mod.discord],
    ['Discord ID', mod.discord_id, true],
    ['Telegram', mod.tg],
    ['ВК', mod.vk],
    ['Форум', mod.forum],
  ].filter(([, v]) => !!v) as [string, string, boolean?][];

  const exit = useRef<HTMLDivElement>(null);
  useExit(exit, 'translateY(100%)', true);

  return (
    <div ref={exit} className="flex min-h-0 flex-1 flex-col">
      <div
        className="flex shrink-0 items-start gap-4 border-b border-t-4 border-b-line p-5"
        style={{ borderTopColor: `hsl(${avatarHue(mod.nick_name)} 45% 55%)` }}
      >
        <Avatar nick={mod.nick_name} size={64} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-xl font-semibold tracking-tight">{mod.nick_name}</h2>
          <div className="mt-1"><RankTag level={mod.position} /></div>
        </div>
        <button onClick={onClose} aria-label="Закрыть профиль" className={`-mr-1 -mt-1 flex h-9 w-9 items-center justify-center rounded-lg text-soft hover:bg-raised hover:text-content lg:hidden ${FOCUS}`}>
          <X size={18} />
        </button>
      </div>

      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain p-5">
        <section>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-[0.08em] text-soft">Должность</h3>
          <Ladder current={mod.position} target={target} />
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button variant="up" onClick={() => setPending(1)} disabled={!canUp} title={canUp ? undefined : 'Выше этой должности повысить нельзя'}>
                <ArrowUp size={15} />Повысить
              </Button>
              <Button variant="down" onClick={() => setPending(-1)} disabled={!canDown} title={canDown ? undefined : 'Это минимальная должность'}>
                <ArrowDown size={15} />Понизить
              </Button>
            </div>
          <PromoProgress mod={mod} />
        </section>

        <section>
          <h3 className="mb-1 text-xs font-semibold uppercase tracking-[0.08em] text-soft">Контакты</h3>
          {contacts.length ? (
            <div className="divide-y divide-line">
              {contacts.map(([l, v, m]) => <ContactRow key={l} label={l} value={v} mono={m} notify={notify} />)}
            </div>
          ) : (
            <p className="py-2 text-sm text-soft">Контакты не указаны</p>
          )}
        </section>

        <section>
          <h3 className="mb-1 text-xs font-semibold uppercase tracking-[0.08em] text-soft">О человеке</h3>
          <dl className="divide-y divide-line text-sm">
            {[
              ['В команде', `${tenure(mod.created_at)} · с ${formatDate(mod.created_at)}`],
              ['Часовой пояс', mod.timezone],
              ['Возраст', mod.age],
              ['Дата рождения', mod.birth_date ? formatDate(mod.birth_date) : ''],
            ].filter(([, v]) => v).map(([k, v]) => (
              <div key={k} className="flex gap-3 py-2">
                <dt className="w-[108px] shrink-0 text-[13px] text-soft">{k}</dt>
                <dd className="min-w-0 flex-1">{v}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <div className="shrink-0 space-y-2 border-t border-line p-4">
        {pending ? (
            <div className="animate-rise rounded-lg border border-accent/30 bg-accent/[0.07] p-3.5">
              <p className="text-sm">
                {pending === 1 ? 'Повысить' : 'Понизить'} <b>{mod.nick_name}</b> до «{rankOf(mod.position + pending).label}»?
              </p>
              <div className="mt-3 flex gap-2">
                <Button variant="primary" onClick={run} disabled={busy} className="flex-1">
                  {busy ? 'Применяем…' : 'Подтвердить'}
                </Button>
                <Button variant="ghost" onClick={() => setPending(null)} disabled={busy}>Отмена</Button>
              </div>
            </div>
        ) : (
          <>
        <Button onClick={onEdit} className="w-full">Редактировать данные</Button>
        <Button variant="danger" onClick={onDismiss} className="w-full">
          <UserMinus size={16} />Снять с должности
        </Button>
          </>
        )}
      </div>
    </div>
  );
}

/* ───────────────────────── Список ───────────────────────── */

function RosterRow({ mod, active, onSelect, delay, rowRef }: {
  mod: Moderator;
  active: boolean;
  onSelect: () => void;
  delay: number;
  rowRef: (el: HTMLButtonElement | null) => void;
}) {
  return (
    <button
      ref={rowRef}
      onClick={onSelect}
      aria-current={active}
      className={`tile animate-rise ${FOCUS}`}
      style={{ '--c': rankColor(mod.position), animationDelay: `${delay}ms` } as React.CSSProperties}
    >
      <span className="flex items-center gap-3">
        <Avatar nick={mod.nick_name} size={44} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-bold">{mod.nick_name}</span>
          <span className="block truncate text-[13px]" style={{ color: 'rgb(var(--c))' }}>{rankOf(mod.position).label}</span>
        </span>
      </span>
      <span className="mt-4 flex items-center justify-between text-xs text-muted">
        <span>В команде {tenure(mod.created_at)}</span>
        <Pips level={mod.position} />
      </span>
      <PromoProgress mod={mod} compact />
    </button>
  );
}

function Skeleton() {
  return (
    <div className="divide-y divide-line">
      {Array.from({ length: 7 }, (_, i) => (
        <div key={i} className="flex animate-shimmer items-center gap-3 px-4 py-3" style={{ animationDelay: `${i * 80}ms` }}>
          <div className="h-9 w-9 rounded-lg bg-raised" />
          <div className="h-3.5 w-36 rounded bg-raised" />
          <div className="ml-auto hidden h-3.5 w-40 rounded bg-raised md:block" />
        </div>
      ))}
    </div>
  );
}

/* ───────────────────────── Приложение ───────────────────────── */

export default function App() {
  const [mods, setMods] = useState<Moderator[] | null>(null);
  const [loadError, setLoadError] = useState<{ code?: string; message: string } | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const [query, setQuery] = useState('');
  const [rankFilter, setRankFilter] = useState(0);
  const [sort, setSort] = useState<SortKey>('rank');
  const [selectedNick, setSelectedNick] = useState<string | null>(null);

  const [assignOpen, setAssignOpen] = useState(false);
  const [dismissOpen, setDismissOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const searchRef = useRef<HTMLInputElement>(null);
  const toastId = useRef(0);

  // Внутри iframe Apps Script высота окна (vh/dvh, fixed bottom-0) считается по iframe,
  // а он выше видимой области: низ шторок уезжает за экран. Меряем, сколько видно на самом деле,
  // и кладём «нижний отступ» в CSS-переменную --vis-bottom.
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const probe = document.createElement('div');
    probe.setAttribute('aria-hidden', 'true');
    probe.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:100%;pointer-events:none;opacity:0';
    document.body.appendChild(probe);

    const root = document.documentElement;
    const io = new IntersectionObserver(
      (entries) => {
        const e = entries[entries.length - 1];
        if (!e || e.intersectionRect.height === 0) return;
        const hidden = Math.round(window.innerHeight - e.intersectionRect.bottom);
        root.style.setProperty('--vis-bottom', `${hidden > 24 ? hidden : 0}px`);
      },
      { threshold: Array.from({ length: 41 }, (_, i) => i / 40) },
    );
    io.observe(probe);
    return () => {
      io.disconnect();
      probe.remove();
      root.style.removeProperty('--vis-bottom');
    };
  }, []);

  // Первые ~секунду после загрузки строки появляются «лесенкой», потом — без задержки.
  const [intro, setIntro] = useState(true);
  const loaded = mods !== null;
  useEffect(() => {
    if (!loaded) return;
    const t = setTimeout(() => setIntro(false), 900);
    return () => clearTimeout(t);
  }, [loaded]);

  // Плавное перемещение строк после повышения/понижения/снятия/назначения (приём FLIP).
  const rowEls = useRef(new Map<string, HTMLElement>());
  const flipFrom = useRef<{ tops: Map<string, number>; highlight?: string } | null>(null);

  const snapshotRows = useCallback((highlight?: string) => {
    const tops = new Map<string, number>();
    rowEls.current.forEach((el, id) => tops.set(id, el.getBoundingClientRect().top));
    flipFrom.current = { tops, highlight };
  }, []);

  useLayoutEffect(() => {
    const from = flipFrom.current;
    if (!from) return;
    flipFrom.current = null;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    rowEls.current.forEach((el, id) => {
      const oldTop = from.tops.get(id);
      if (oldTop !== undefined) {
        const dy = oldTop - el.getBoundingClientRect().top;
        if (Math.abs(dy) >= 1) {
          el.animate(
            [{ transform: `translateY(${dy}px)` }, { transform: 'none' }],
            { duration: 380, easing: 'cubic-bezier(.2,.7,.2,1)' },
          );
        }
      }
      if (id === from.highlight) {
        el.animate(
          [{ backgroundColor: 'rgba(139,124,255,0.28)' }, { backgroundColor: 'rgba(139,124,255,0)' }],
          { duration: 1100, easing: 'ease-out' },
        );
      }
    });
  }, [mods]);

  const notify = useCallback((t: Omit<Toast, 'id'>) => {
    setToasts((p) => [...p.slice(-3), { ...t, id: ++toastId.current }]);
  }, []);
  const dismissToast = useCallback((id: number) => setToasts((p) => p.filter((t) => t.id !== id)), []);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      setMods(await gasApi.list());
      setLoadError(null);
    } catch (e) {
      const err = e as GasBridgeError;
      setLoadError({ code: err.code, message: err.message });
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  // «/» — быстрый поиск, Esc — снять выделение
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement).tagName;
      const typing = tag === 'INPUT' || tag === 'TEXTAREA';
      if (e.key === '/' && !typing && !assignOpen && !dismissOpen && !editOpen) {
        e.preventDefault();
        searchRef.current?.focus();
      }
      if (e.key === 'Escape' && !assignOpen && !dismissOpen && !editOpen && !typing) setSelectedNick(null);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [assignOpen, dismissOpen, editOpen]);

  const counts = useMemo(() => {
    const c = new Map<number, number>();
    (mods ?? []).forEach((m) => c.set(m.position, (c.get(m.position) ?? 0) + 1));
    return c;
  }, [mods]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = (mods ?? []).filter(
      (m) => (!rankFilter || m.position === rankFilter) && (!q || m.nick_name.toLowerCase().includes(q)),
    );
    const byName = (a: Moderator, b: Moderator) => a.nick_name.localeCompare(b.nick_name, 'ru');
    const time = (m: Moderator) => parseDate(m.created_at)?.getTime() ?? 0;
    // Повышений ещё не было — должность получена в день назначения.
    const since = (m: Moderator) => parseDate(m.updated_at)?.getTime() ?? time(m);
    return [...list].sort((a, b) =>
      sort === 'name' ? byName(a, b)
      : sort === 'date' ? time(b) - time(a) || byName(a, b)
      : b.position - a.position
        // внутри должности: кто раньше получил её, тот выше; без даты в конце
        || (since(a) || Infinity) - (since(b) || Infinity) || byName(a, b));
  }, [mods, query, rankFilter, sort]);

  const selected = mods?.find((m) => m.nick_name === selectedNick) ?? null;

  async function changePosition(mod: Moderator, dir: 1 | -1): Promise<boolean> {
    try {
      await gasApi.changePosition(mod.nick_name, dir);
    } catch (e) {
      notify({ type: 'error', title: 'Не удалось изменить должность', message: (e as Error).message });
      return false;
    }
    snapshotRows(mod.id);
    notify({
      type: 'success',
      title: dir === 1 ? 'Модератор повышен' : 'Модератор понижен',
      message: `${mod.nick_name} → ${rankOf(mod.position + dir).label}`,
    });
    await load();
    return true;
  }

  const total = mods?.length ?? 0;
  const filtersActive = !!query.trim() || rankFilter !== 0;

  return (
    <div className="min-h-screen bg-app font-sans text-content">
      <div className="mx-auto flex min-h-screen max-w-[1240px] flex-col px-4 pb-10 pt-6 sm:px-6 lg:pt-10">

        {loadError && !mods ? (
          <div className="mx-auto mt-10 max-w-md animate-rise rounded-2xl border border-line bg-panel p-8 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-raised text-muted">
              <WifiOff size={22} />
            </div>
            <h2 className="text-lg font-semibold">
              {loadError.code === 'OPENED_DIRECTLY' ? 'Откройте через Apps Script' : 'Не удалось загрузить список'}
            </h2>
            <p className="mt-2 text-sm text-muted">{loadError.message}</p>
            {loadError.code !== 'OPENED_DIRECTLY' && (
              <Button onClick={() => void load()} className="mt-5"><RefreshCw size={15} />Повторить</Button>
            )}
          </div>
        ) : (
          <div className="grid flex-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
            {/* Левая колонка */}
            <section className="min-w-0 animate-rise">
              <div className="mb-3 flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                  <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-soft" />
                  <input
                    ref={searchRef}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Найти по нику"
                    aria-label="Поиск по нику"
                    className={`${INPUT} pl-10 pr-10`}
                  />
                  {query ? (
                    <button onClick={() => setQuery('')} aria-label="Очистить" className={`absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-soft hover:text-content ${FOCUS}`}>
                      <X size={15} />
                    </button>
                  ) : (
                    <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border border-line px-1.5 font-mono text-[11px] text-soft sm:block">/</kbd>
                  )}
                </div>
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value as SortKey)}
                  aria-label="Сортировка"
                  className={`${INPUT} sm:w-48`}
                >
                  {SORTS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
                </select>
                <div className="flex gap-2">
                  <Button onClick={() => void load()} disabled={refreshing} aria-label="Обновить список" className="w-11 !px-0">
                    <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
                  </Button>
                  <Button variant="primary" onClick={() => setAssignOpen(true)} disabled={!mods} className="flex-1">
                    <Plus size={17} />Назначить
                  </Button>
                </div>
              </div>

              {/* Фильтр по должностям */}
              <div className="mb-3 flex gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Фильтр по должности">
                {[{ level: 0, label: 'Все' }, ...[...RANKS].reverse()].map((r) => {
                  const n = r.level === 0 ? total : counts.get(r.level) ?? 0;
                  const on = rankFilter === r.level;
                  return (
                    <button
                      key={r.level}
                      role="tab"
                      aria-selected={on}
                      onClick={() => setRankFilter(r.level)}
                      className={`flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-[13px] transition-colors ${FOCUS} ${
                        on ? 'border-accent/50 bg-accent/10 text-content'
                        : n === 0 && r.level !== 0 ? 'border-line text-soft/60 hover:border-line-strong'
                        : 'border-line text-muted hover:border-line-strong hover:text-content'
                      }`}
                    >
                      {r.label}
                      <span className={`font-mono text-xs tabular-nums ${on ? 'text-accent' : 'text-soft'}`}>{n}</span>
                    </button>
                  );
                })}
              </div>

              {!mods ? <Skeleton /> : visible.length === 0 ? (
                <div className="rounded-2xl border border-line bg-panel">
                  <div className="px-6 py-16 text-center">
                    <Users size={32} className="mx-auto mb-3 text-soft" />
                    <p className="font-medium">{filtersActive ? 'Никого не нашли' : 'В команде пока никого нет'}</p>
                    <p className="mx-auto mt-1 max-w-xs text-sm text-muted">
                      {filtersActive ? 'Попробуйте другой ник или сбросьте фильтр по должности.' : 'Назначьте первого модератора, и он появится здесь.'}
                    </p>
                    <div className="mt-5">
                      {filtersActive
                        ? <Button onClick={() => { setQuery(''); setRankFilter(0); }}>Сбросить фильтры</Button>
                        : <Button variant="primary" onClick={() => setAssignOpen(true)}><Plus size={16} />Назначить</Button>}
                    </div>
                  </div>
                </div>
              ) : (
                [
                  { title: 'Руководство', list: visible.filter((m) => m.position >= 4) },
                  { title: 'Модераторы', list: visible.filter((m) => m.position < 4) },
                ].filter((g) => g.list.length).map((g) => (
                  <div key={g.title} className="mb-6">
                    <h2 className="sec mb-2.5 text-base font-bold">{g.title}</h2>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {g.list.map((m, i) => (
                        <RosterRow
                          key={m.id}
                          mod={m}
                          active={m.nick_name === selectedNick}
                          onSelect={() => setSelectedNick(m.nick_name)}
                          delay={intro ? Math.min(i, 14) * 35 : 0}
                          rowRef={(el) => {
                            if (el) rowEls.current.set(m.id, el);
                            else rowEls.current.delete(m.id);
                          }}
                        />
                      ))}
                    </div>
                  </div>
                ))
              )}

              {mods && visible.length > 0 && (
                <p className="mt-3 px-1 text-xs text-soft">
                  {filtersActive ? `Показано ${visible.length} из ${total}` : 'Нажмите на человека, чтобы открыть профиль и действия'}
                </p>
              )}
            </section>

            {/* Правая колонка: профиль */}
            {selected && <button aria-label="Закрыть" className="fixed inset-0 z-30 animate-fade bg-black/60 lg:hidden" onClick={() => setSelectedNick(null)} />}
            <aside
              className={`${
                selected
                  ? 'fixed inset-x-0 bottom-[var(--vis-bottom,0px)] z-40 flex max-h-[calc(88dvh-var(--vis-bottom,0px))] flex-col animate-sheet rounded-t-2xl border-t lg:static lg:z-auto lg:max-h-[calc(100dvh-5rem)] lg:animate-none lg:rounded-xl lg:border'
                  : 'hidden lg:flex lg:flex-col lg:rounded-xl lg:border'
              } overflow-hidden border-line bg-panel lg:sticky lg:top-6 lg:h-[calc(100dvh-5rem)] lg:min-h-[420px]`}
            >
              {selected ? (
                <Profile
                  key={selected.id}
                  mod={selected}
                  onClose={() => setSelectedNick(null)}
                  onChange={changePosition}
                  onEdit={() => setEditOpen(true)}
                  onDismiss={() => setDismissOpen(true)}
                  notify={notify}
                />
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-raised text-soft">
                    <ChevronRight size={20} />
                  </div>
                  <p className="font-medium">Выберите модератора</p>
                  <p className="mt-1 text-sm text-muted">Здесь появятся контакты, должность и действия: повысить, понизить, снять.</p>
                </div>
              )}
            </aside>
          </div>
        )}
      </div>

      {assignOpen && mods && (
        <AssignModal
          existing={mods}
          onClose={() => setAssignOpen(false)}
          notify={notify}
          onDone={async (nick) => { snapshotRows(nick); await load(); setSelectedNick(nick); }}
        />
      )}
      {editOpen && selected && mods && (
        <EditModal
          mod={selected}
          existing={mods}
          onClose={() => setEditOpen(false)}
          notify={notify}
          onDone={async (nick) => { await load(); setSelectedNick(nick); }}
        />
      )}
      {dismissOpen && selected && (
        <DismissModal
          mod={selected}
          onClose={() => setDismissOpen(false)}
          notify={notify}
          onDone={async () => { setSelectedNick(null); snapshotRows(); await load(); }}
        />
      )}
      <Toasts toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
