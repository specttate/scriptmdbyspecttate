import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft, ArrowUpCircle, ArrowDownCircle, ChevronRight, Search, Check,
  UserPlus, UserMinus, Users, Shield, Send, MessageCircle, Hash,
  Calendar, Clock, X, CheckCircle2, XCircle, Info, AlertTriangle,
} from 'lucide-react';
import { gasApi } from './gas-api';

interface Moderator {
  id: string;
  nick_name: string;
  timezone: string;
  vk: string;
  forum: string;
  tg: string;
  discord: string;
  discord_id: string;
  age: string;
  position: number;
  created_at: string;
  updated_at: string;
}

/* ── Position helpers ── */

interface PositionInfo {
  label: string;
  color: string;
  bg: string;
  border: string;
}

const POSITIONS: Record<number, PositionInfo> = {
  1: { label: 'Мл. Модератор', color: '#93c5fd', bg: 'rgba(59, 130, 246, 0.10)', border: 'rgba(96, 165, 250, 0.24)' },
  2: { label: 'Модератор', color: '#67e8f9', bg: 'rgba(6, 182, 212, 0.10)', border: 'rgba(34, 211, 238, 0.22)' },
  3: { label: 'Ст. Модератор', color: '#fcd34d', bg: 'rgba(245, 158, 11, 0.10)', border: 'rgba(251, 191, 36, 0.22)' },
  4: { label: 'Куратор', color: '#fdba74', bg: 'rgba(249, 115, 22, 0.10)', border: 'rgba(251, 146, 60, 0.22)' },
  5: { label: 'Зам. Гл. Модератора', color: '#fca5a5', bg: 'rgba(239, 68, 68, 0.10)', border: 'rgba(248, 113, 113, 0.22)' },
  6: { label: 'Гл. Модератор', color: '#d8b4fe', bg: 'rgba(168, 85, 247, 0.10)', border: 'rgba(192, 132, 252, 0.22)' },
};

function getPositionInfo(position: number): PositionInfo {
  return POSITIONS[position] || POSITIONS[1];
}
function getNextPosition(position: number): number {
  return position < 6 ? position + 1 : 6;
}
function getPrevPosition(position: number): number {
  return position > 1 ? position - 1 : 1;
}

/* ── Notice types ── */

type NoticeType = 'success' | 'error' | 'info';
interface NoticeData { type: NoticeType; title: string; message: string }

type ViewName = 'main' | 'assign' | 'promote' | 'demote' | 'dismiss' | 'list';

/* ── SpaceBackground ── */

interface Star {
  x: number;
  y: number;
  size: number;
  alpha: number;
  color: [number, number, number];
}

function pseudoRandom(value: number): number {
  const x = Math.sin(value * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

const STAR_COLORS: [number, number, number][] = [
  [226, 232, 240], [186, 215, 245], [147, 197, 253], [203, 213, 225],
];

function SpaceBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    function drawSpace() {
      if (!canvas || !ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = window.innerWidth;
      const height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const glows = [
        { x: width * 0.12, y: -height * 0.08, radius: Math.max(width, height) * 0.72, color: [37, 99, 235], alpha: 0.10 },
        { x: width * 0.9, y: height * 0.88, radius: Math.max(width, height) * 0.62, color: [8, 145, 178], alpha: 0.065 },
      ];

      glows.forEach((glow) => {
        const [r, g, b] = glow.color;
        const gradient = ctx.createRadialGradient(glow.x, glow.y, 0, glow.x, glow.y, glow.radius);
        gradient.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${glow.alpha})`);
        gradient.addColorStop(0.45, `rgba(${r}, ${g}, ${b}, ${glow.alpha * 0.35})`);
        gradient.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
        ctx.fillStyle = gradient;
        ctx.fillRect(glow.x - glow.radius, glow.y - glow.radius, glow.radius * 2, glow.radius * 2);
      });

      const starCount = width < 600 ? 42 : 88;
      const stars: Star[] = Array.from({ length: starCount }, (_, i) => ({
        x: pseudoRandom(i + 2) * width,
        y: pseudoRandom(i + 94) * height,
        size: 0.45 + pseudoRandom(i + 672) * 0.85,
        alpha: 0.10 + pseudoRandom(i + 811) * 0.28,
        color: STAR_COLORS[Math.floor(pseudoRandom(i + 77) * STAR_COLORS.length)],
      }));

      stars.forEach((star) => {
        const [r, g, b] = star.color;
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${star.alpha})`;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    drawSpace();
    window.addEventListener('resize', drawSpace);
    return () => window.removeEventListener('resize', drawSpace);
  }, []);

  return <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-0 h-full w-full" aria-hidden="true" />;
}

/* ── Shared controls ── */

const CONTROL_FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 focus-visible:ring-offset-2 focus-visible:ring-offset-app';
const INPUT_STYLES = `w-full rounded-xl border border-line bg-white/[0.035] px-4 py-2.5 text-content placeholder:text-soft outline-none transition-colors hover:border-line-strong focus:border-sky-400/50 focus:bg-white/[0.05] ${CONTROL_FOCUS}`;

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary: 'border border-sky-400/40 bg-sky-400 text-slate-950 shadow-[0_8px_24px_rgba(56,189,248,0.12)] hover:border-sky-300/60 hover:bg-sky-300',
  secondary: 'border border-line bg-white/[0.035] text-content hover:border-line-strong hover:bg-white/[0.07]',
  danger: 'border border-red-400/30 bg-red-500 text-white shadow-[0_8px_24px_rgba(239,68,68,0.12)] hover:border-red-300/40 hover:bg-red-400',
  ghost: 'border border-transparent text-muted hover:bg-white/[0.05] hover:text-content',
};

function Button({ variant = 'secondary', className = '', type = 'button', ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none ${CONTROL_FOCUS} ${BUTTON_VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}

function PositionBadge({ position, className = '' }: { position: number; className?: string }) {
  const pos = getPositionInfo(position);
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium ${className}`}
      style={{ backgroundColor: pos.bg, color: pos.color, borderColor: pos.border }}
    >
      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" />
      {pos.label}
    </span>
  );
}

/* ── Picker modal ── */

interface PickerProps {
  open: boolean;
  title: string;
  moderators: Moderator[];
  onPick: (moderator: Moderator) => void;
  onClose: () => void;
}

function Picker({ open, title, moderators, onPick, onClose }: PickerProps) {
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    if (open) { setQuery(''); setSelectedId(null); }
  }, [open]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') onClose(); }
    if (open) window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const filtered = moderators.filter((m) => m.nick_name.toLowerCase().includes(query.toLowerCase()));
  const selected = moderators.find((m) => m.id === selectedId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 animate-[fadeIn_0.2s_ease] bg-slate-950/75 backdrop-blur-sm" onClick={onClose} />
      <div className="relative flex max-h-[calc(100dvh-2rem)] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-line bg-panel shadow-panel animate-[slideUp_0.25s_ease]">
        <div className="flex items-center justify-between border-b border-line px-5 py-4 sm:px-6">
          <h3 className="text-lg font-semibold tracking-[-0.01em] text-content">{title}</h3>
          <button onClick={onClose} aria-label="Закрыть" className={`flex h-9 w-9 items-center justify-center rounded-lg text-soft transition-colors hover:bg-white/[0.06] hover:text-content ${CONTROL_FOCUS}`}>
            <X size={19} />
          </button>
        </div>
        <div className="overflow-y-auto p-5 sm:p-6">
          <div className="relative mb-4">
            <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-soft" />
            <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Поиск по нику..." autoFocus
              className={`${INPUT_STYLES} pl-11`} />
          </div>
          <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
            {filtered.length === 0 && <p className="py-8 text-center text-sm text-soft">Ничего не найдено</p>}
            {filtered.map((mod) => {
              const pos = getPositionInfo(mod.position);
              const isSelected = mod.id === selectedId;
              return (
                <button key={mod.id} onClick={() => setSelectedId(mod.id)}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${CONTROL_FOCUS} ${isSelected ? 'border-sky-400/45 bg-sky-400/[0.08]' : 'border-line bg-white/[0.025] hover:border-line-strong hover:bg-white/[0.05]'}`}>
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-sm font-bold" style={{ backgroundColor: pos.bg, color: pos.color, borderColor: pos.border }}>
                      {mod.nick_name.charAt(0).toUpperCase()}
                    </div>
                    <span className="truncate font-medium text-content">{mod.nick_name}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <PositionBadge position={mod.position} />
                    {isSelected && <Check size={18} className="text-sky-400" />}
                  </div>
                </button>
              );
            })}
          </div>
          <div className="mt-6 flex justify-end gap-3">
            <Button onClick={onClose}>Отмена</Button>
            <Button variant="primary" onClick={() => selected && onPick(selected)} disabled={!selected}>Выбрать</Button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── ResultNotice toast ── */

function ResultNotice({ notice, onDismiss }: { notice: NoticeData | null; onDismiss: () => void }) {
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(onDismiss, 5000);
    return () => clearTimeout(timer);
  }, [notice, onDismiss]);

  if (!notice) return null;

  const Icon = notice.type === 'success' ? CheckCircle2 : notice.type === 'error' ? XCircle : Info;
  const color = notice.type === 'success' ? 'border-emerald-400/25' : notice.type === 'error' ? 'border-red-400/25' : 'border-sky-400/25';
  const iconColor = notice.type === 'success' ? 'text-emerald-400' : notice.type === 'error' ? 'text-red-400' : 'text-sky-400';

  return (
    <div className="fixed right-6 top-6 z-[60] animate-[slideInRight_0.25s_ease]">
      <div className={`flex items-start gap-3 rounded-xl border bg-panel px-5 py-4 shadow-panel ${color}`}>
        <Icon size={21} className={`${iconColor} mt-0.5 shrink-0`} />
        <div className="min-w-[200px] max-w-sm">
          <p className="font-semibold text-content">{notice.title}</p>
          <p className="mt-0.5 text-sm text-muted">{notice.message}</p>
        </div>
        <button onClick={onDismiss} aria-label="Закрыть уведомление" className={`ml-2 rounded-md p-1 text-soft transition-colors hover:bg-white/[0.05] hover:text-content ${CONTROL_FOCUS}`}>
          <X size={17} />
        </button>
      </div>
    </div>
  );
}

/* ── MainView ── */

function ActionCard({ icon, title, description, accent, onClick }: { icon: React.ReactNode; title: string; description: string; accent: string; onClick: () => void }) {
  return (
    <button onClick={onClick}
      className={`group relative flex flex-col items-start gap-4 rounded-2xl border border-line bg-panel p-6 text-left shadow-panel transition-colors hover:border-line-strong hover:bg-raised ${CONTROL_FOCUS}`}>
      <div className="flex h-12 w-12 items-center justify-center rounded-xl border transition-colors" style={{ backgroundColor: accent + '12', color: accent, borderColor: accent + '24' }}>{icon}</div>
      <div>
        <h3 className="text-lg font-semibold tracking-[-0.01em] text-content">{title}</h3>
        <p className="mt-1 text-sm leading-6 text-muted">{description}</p>
      </div>
    </button>
  );
}

function MainView({ onNavigate, moderatorCount }: { onNavigate: (view: ViewName) => void; moderatorCount: number }) {
  return (
    <div className="relative z-10 mx-auto flex min-h-screen max-w-5xl flex-col items-center justify-center px-4 py-16">
      <div className="mb-2 flex items-center gap-2 rounded-full border border-line bg-panel px-4 py-1.5 text-xs font-medium text-muted">
        <Shield size={14} className="text-sky-400" />Панель управления
      </div>
      <h1 className="mt-4 text-center text-4xl font-bold tracking-[-0.035em] text-content sm:text-5xl md:text-6xl">
        Управление<br />
        <span className="text-sky-300">модераторами</span>
      </h1>
      <p className="mt-5 max-w-xl text-center text-base text-muted sm:text-lg">Назначение, повышение, понижение и снятие модераторов. Все в одном месте.</p>
      <div className="mt-4 flex items-center gap-2 rounded-xl border border-line bg-panel px-5 py-2.5 text-sm text-muted">
        <Users size={16} className="text-sky-400" /><span>Активных модераторов: </span><span className="font-bold tabular-nums text-content">{moderatorCount}</span>
      </div>
      <div className="mt-12 grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <ActionCard icon={<UserPlus size={24} />} title="Назначить" description="Добавить нового модератора в команду" accent="#38bdf8" onClick={() => onNavigate('assign')} />
        <ActionCard icon={<ArrowUpCircle size={24} />} title="Повысить" description="Повысить модератора в должности" accent="#fbbf24" onClick={() => onNavigate('promote')} />
        <ActionCard icon={<ArrowDownCircle size={24} />} title="Понизить" description="Понизить модератора в должности" accent="#fb923c" onClick={() => onNavigate('demote')} />
        <ActionCard icon={<UserMinus size={24} />} title="Снять" description="Снять модератора с должности" accent="#f87171" onClick={() => onNavigate('dismiss')} />
        <ActionCard icon={<Users size={24} />} title="Список модераторов" description="Просмотр всех активных модераторов" accent="#93c5fd" onClick={() => onNavigate('list')} />
      </div>
    </div>
  );
}

/* ── AssignView ── */

function Field({ label, value, onChange, placeholder, required, type = 'text' }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; required?: boolean; type?: string }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-muted">{label} {required && <span className="text-sky-400">*</span>}</label>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        className={INPUT_STYLES} />
    </div>
  );
}

function AssignView({ onBack, onResult }: { onBack: () => void; onResult: (notice: NoticeData) => void }) {
  const [nickName, setNickName] = useState('');
  const [vk, setVk] = useState('');
  const [forum, setForum] = useState('');
  const [tg, setTg] = useState('');
  const [discord, setDiscord] = useState('');
  const [discordId, setDiscordId] = useState('');
  const [timezone, setTimezone] = useState('');
  const [age, setAge] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!nickName.trim()) return;
    setSubmitting(true);
    const data = { nickName: nickName.trim(), vk: vk.trim(), forum: forum.trim(), tg: tg.trim(), discord: discord.trim(), discordId: discordId.trim(), timezone: timezone.trim(), age: age.trim() };
    try {
      await gasApi.assign(data);
    } catch (error) {
      const apiError = error as Error & { code?: string };
      onResult(apiError.code === 'DUPLICATE'
        ? { type: 'error', title: 'Ник уже занят', message: `Модератор с ником "${data.nickName}" уже существует.` }
        : { type: 'error', title: 'Ошибка', message: apiError.message });
      return;
    } finally {
      setSubmitting(false);
    }
    onResult({ type: 'success', title: 'Модератор назначен', message: `${data.nickName} успешно добавлен в команду.` });
    onBack();
  }

  return (
    <div className="relative z-10 mx-auto min-h-screen max-w-2xl px-4 py-8">
      <Button variant="ghost" onClick={onBack} className="mb-6 -ml-3 font-medium"><ArrowLeft size={18} />Назад</Button>
      <div className="mb-8 flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-sky-400/20 bg-sky-400/10 text-sky-400"><UserPlus size={23} /></div>
        <div><h1 className="text-2xl font-bold tracking-[-0.025em] text-content">Назначить модератора</h1><p className="text-sm text-muted">Заполните данные нового модератора</p></div>
      </div>
      <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl border border-line bg-panel p-6 shadow-panel sm:p-8">
        <Field label="Ник" value={nickName} onChange={setNickName} placeholder="Введите ник" required />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="ВК" value={vk} onChange={setVk} placeholder="Ссылка или ID" />
          <Field label="Форум" value={forum} onChange={setForum} placeholder="Ссылка или ID" />
          <Field label="Telegram" value={tg} onChange={setTg} placeholder="@username" />
          <Field label="Discord" value={discord} onChange={setDiscord} placeholder="username" />
          <Field label="Discord ID" value={discordId} onChange={setDiscordId} placeholder="ID" />
          <Field label="Часовой пояс" value={timezone} onChange={setTimezone} placeholder="МСК" />
          <Field label="Возраст" value={age} onChange={setAge} placeholder="Возраст" />
        </div>
        <div className="flex justify-end pt-2">
          <Button type="submit" variant="primary" disabled={submitting || !nickName.trim()} className="px-6 py-3">
            <Send size={16} />{submitting ? 'Назначение...' : 'Назначить'}
          </Button>
        </div>
      </form>
    </div>
  );
}

/* ── ActionView (promote/demote) ── */

function ActionView({ mode, moderators, onBack, onResult, onModeratorsChanged }: {
  mode: 'promote' | 'demote'; moderators: Moderator[]; onBack: () => void; onResult: (notice: NoticeData) => void; onModeratorsChanged: () => void;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [selected, setSelected] = useState<Moderator | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isPromote = mode === 'promote';
  const Icon = isPromote ? ArrowUpCircle : ArrowDownCircle;
  const accent = isPromote ? '#fbbf24' : '#fb923c';
  const eligible = moderators.filter((m) => isPromote ? m.position < 5 : m.position > 1);
  const targetPosition = selected ? (isPromote ? getNextPosition(selected.position) : getPrevPosition(selected.position)) : null;

  async function handleConfirm() {
    if (!selected || !targetPosition) return;
    setSubmitting(true);
    try {
      await gasApi.changePosition(selected.nick_name, isPromote ? 1 : -1);
    } catch (error) {
      onResult({ type: 'error', title: 'Ошибка', message: (error as Error).message });
      return;
    } finally {
      setSubmitting(false);
    }
    const posInfo = getPositionInfo(targetPosition);
    onResult({ type: 'success', title: isPromote ? 'Модератор повышен' : 'Модератор понижен', message: `${selected.nick_name} → ${posInfo.label}` });
    onModeratorsChanged();
    onBack();
  }

  return (
    <div className="relative z-10 mx-auto min-h-screen max-w-2xl px-4 py-8">
      <Button variant="ghost" onClick={onBack} className="mb-6 -ml-3 font-medium"><ArrowLeft size={18} />Назад</Button>
      <div className="mb-8 flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border" style={{ backgroundColor: accent + '12', color: accent, borderColor: accent + '24' }}><Icon size={23} /></div>
        <div>
          <h1 className="text-2xl font-bold tracking-[-0.025em] text-content">{isPromote ? 'Повысить модератора' : 'Понизить модератора'}</h1>
          <p className="text-sm text-muted">{isPromote ? 'Выберите модератора для повышения' : 'Выберите модератора для понижения'}</p>
        </div>
      </div>
      <div className="space-y-4 rounded-2xl border border-line bg-panel p-6 shadow-panel sm:p-8">
        {eligible.length === 0 ? (
          <p className="py-12 text-center text-soft">{isPromote ? 'Нет модераторов, доступных для повышения' : 'Нет модераторов, доступных для понижения'}</p>
        ) : (
          <>
            <button onClick={() => setPickerOpen(true)}
              className={`flex w-full items-center justify-between rounded-xl border border-line bg-white/[0.025] px-5 py-4 text-left transition-colors hover:border-line-strong hover:bg-white/[0.05] ${CONTROL_FOCUS}`}>
              <div><p className="text-sm text-muted">{isPromote ? 'Кого повысить?' : 'Кого понизить?'}</p><p className="mt-0.5 font-medium text-content">{selected ? selected.nick_name : 'Выберите модератора'}</p></div>
              <ChevronRight size={20} className="text-soft" />
            </button>
            {selected && targetPosition && (
              <div className="animate-[fadeIn_0.25s_ease] rounded-xl border border-line bg-raised p-5">
                <p className="mb-3 text-sm text-muted">Изменение должности:</p>
                <div className="flex flex-wrap items-center gap-3">
                  <PositionBadge position={selected.position} className="px-3 text-sm" />
                  <ChevronRight size={18} className="text-soft" />
                  <PositionBadge position={targetPosition} className="px-3 text-sm" />
                </div>
              </div>
            )}
            {selected && (
              <div className="flex justify-end pt-2">
                <Button variant="primary" onClick={handleConfirm} disabled={submitting} className="px-6 py-3">
                  {submitting ? 'Выполнение...' : isPromote ? 'Повысить' : 'Понизить'}
                </Button>
              </div>
            )}
          </>
        )}
      </div>
      <Picker open={pickerOpen} title="Выберите модератора" moderators={eligible}
        onPick={(mod) => { setSelected(mod); setPickerOpen(false); }} onClose={() => setPickerOpen(false)} />
    </div>
  );
}

/* ── DismissView ── */

function DismissView({ moderators, onBack, onResult, onModeratorsChanged }: {
  moderators: Moderator[]; onBack: () => void; onResult: (notice: NoticeData) => void; onModeratorsChanged: () => void;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [selected, setSelected] = useState<Moderator | null>(null);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleConfirm() {
    if (!selected || !reason.trim()) return;
    setSubmitting(true);
    try {
      await gasApi.dismiss(selected.nick_name, reason.trim());
    } catch (error) {
      onResult({ type: 'error', title: 'Ошибка', message: (error as Error).message });
      return;
    } finally {
      setSubmitting(false);
    }
    onResult({ type: 'success', title: 'Модератор снят', message: `${selected.nick_name} снят с должности.` });
    onModeratorsChanged();
    onBack();
  }

  return (
    <div className="relative z-10 mx-auto min-h-screen max-w-2xl px-4 py-8">
      <Button variant="ghost" onClick={onBack} className="mb-6 -ml-3 font-medium"><ArrowLeft size={18} />Назад</Button>
      <div className="mb-8 flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-red-400/20 bg-red-400/10 text-red-400"><UserMinus size={23} /></div>
        <div><h1 className="text-2xl font-bold tracking-[-0.025em] text-content">Снять модератора</h1><p className="text-sm text-muted">Удалить модератора и перенести в архив</p></div>
      </div>
      <div className="space-y-4 rounded-2xl border border-line bg-panel p-6 shadow-panel sm:p-8">
        {moderators.length === 0 ? (
          <p className="py-12 text-center text-soft">Нет активных модераторов</p>
        ) : (
          <>
            <button onClick={() => setPickerOpen(true)}
              className={`flex w-full items-center justify-between rounded-xl border border-line bg-white/[0.025] px-5 py-4 text-left transition-colors hover:border-line-strong hover:bg-white/[0.05] ${CONTROL_FOCUS}`}>
              <div><p className="text-sm text-muted">Кого снять?</p><p className="mt-0.5 font-medium text-content">{selected ? selected.nick_name : 'Выберите модератора'}</p></div>
              <ChevronRight size={20} className="text-soft" />
            </button>
            {selected && (
              <div className="animate-[fadeIn_0.25s_ease] space-y-4 rounded-xl border border-line bg-raised p-5">
                <div><PositionBadge position={selected.position} className="px-3 text-sm" /></div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-muted">Причина снятия <span className="text-red-400">*</span></label>
                  <textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Укажите причину..." rows={3}
                    className={`${INPUT_STYLES} resize-none focus:border-red-400/50 focus-visible:ring-red-400/60`} />
                </div>
              </div>
            )}
            {selected && reason.trim() && (
              <div className="flex items-start gap-2 rounded-xl border border-amber-400/20 bg-amber-400/[0.06] px-4 py-3 text-sm text-amber-200/80">
                <AlertTriangle size={16} className="mt-0.5 shrink-0" /><span>Действие необратимо. Модератор будет перенесён в архив.</span>
              </div>
            )}
            {selected && (
              <div className="flex justify-end pt-2">
                <Button variant="danger" onClick={handleConfirm} disabled={submitting || !reason.trim()} className="px-6 py-3">
                  <UserMinus size={16} />{submitting ? 'Снятие...' : 'Снять с должности'}
                </Button>
              </div>
            )}
          </>
        )}
      </div>
      <Picker open={pickerOpen} title="Выберите модератора" moderators={moderators}
        onPick={(mod) => { setSelected(mod); setPickerOpen(false); }} onClose={() => setPickerOpen(false)} />
    </div>
  );
}

/* ── ModeratorsListView ── */

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
}

function ContactItem({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-line bg-white/[0.025] px-3 py-2">
      <span className="shrink-0 text-soft">{icon}</span>
      <span className="shrink-0 text-xs text-soft">{label}:</span>
      <span className="truncate text-sm text-content">{value}</span>
    </div>
  );
}

function ModeratorsListView({ moderators, onBack }: { moderators: Moderator[]; onBack: () => void }) {
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const filtered = moderators.filter((m) => m.nick_name.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="relative z-10 mx-auto min-h-screen max-w-4xl px-4 py-8">
      <Button variant="ghost" onClick={onBack} className="mb-6 -ml-3 font-medium"><ArrowLeft size={18} />Назад</Button>
      <div className="mb-8 flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-sky-400/20 bg-sky-400/10 text-sky-400"><Users size={23} /></div>
        <div><h1 className="text-2xl font-bold tracking-[-0.025em] text-content">Список модераторов</h1><p className="text-sm text-muted">Всего: {moderators.length}</p></div>
      </div>
      <div className="relative mb-6">
        <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-soft" />
        <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Поиск по нику..."
          className={`${INPUT_STYLES} pl-11`} />
      </div>
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-line bg-panel py-16 text-center shadow-panel">
          <Users size={44} className="mx-auto mb-3 text-soft" />
          <p className="text-muted">{moderators.length === 0 ? 'Список модераторов пуст' : 'Ничего не найдено'}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((mod) => {
            const pos = getPositionInfo(mod.position);
            const isExpanded = expandedId === mod.id;
            return (
              <div key={mod.id} className="overflow-hidden rounded-2xl border border-line bg-panel shadow-panel transition-colors hover:border-line-strong">
                <button onClick={() => setExpandedId(isExpanded ? null : mod.id)} className={`flex w-full items-center justify-between gap-3 px-5 py-4 text-left ${CONTROL_FOCUS}`}>
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-sm font-bold" style={{ backgroundColor: pos.bg, color: pos.color, borderColor: pos.border }}>{mod.nick_name.charAt(0).toUpperCase()}</div>
                    <div className="min-w-0"><p className="truncate font-semibold text-content">{mod.nick_name}</p><p className="text-xs text-soft">Назначен: {formatDate(mod.created_at)}</p></div>
                  </div>
                  <PositionBadge position={mod.position} className="shrink-0" />
                </button>
                {isExpanded && (
                  <div className="animate-[fadeIn_0.2s_ease] border-t border-line bg-raised px-5 py-4">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {mod.vk && <ContactItem icon={<Send size={14} />} label="ВК" value={mod.vk} />}
                      {mod.forum && <ContactItem icon={<MessageCircle size={14} />} label="Форум" value={mod.forum} />}
                      {mod.tg && <ContactItem icon={<Send size={14} />} label="Telegram" value={mod.tg} />}
                      {mod.discord && <ContactItem icon={<MessageCircle size={14} />} label="Discord" value={mod.discord} />}
                      {mod.discord_id && <ContactItem icon={<Hash size={14} />} label="Discord ID" value={mod.discord_id} />}
                      {mod.timezone && <ContactItem icon={<Clock size={14} />} label="Часовой пояс" value={mod.timezone} />}
                      {mod.age && <ContactItem icon={<Calendar size={14} />} label="Возраст" value={mod.age} />}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ── App ── */

export default function App() {
  const [view, setView] = useState<ViewName>('main');
  const [moderators, setModerators] = useState<Moderator[]>([]);
  const [notice, setNotice] = useState<NoticeData | null>(null);

  const fetchModerators = useCallback(async () => {
    try {
      const data = await gasApi.list();
      setModerators(data);
    } catch (error) {
      setNotice({ type: 'error', title: 'Ошибка загрузки', message: (error as Error).message });
    }
  }, []);

  useEffect(() => { fetchModerators(); }, [fetchModerators]);

  function navigate(v: ViewName) { setView(v); }
  function handleResult(n: NoticeData) { setNotice(n); }

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-app font-sans text-content">
      <SpaceBackground />
      <div className="relative z-10">
        {view === 'main' && <MainView onNavigate={navigate} moderatorCount={moderators.length} />}
        {view === 'assign' && <AssignView onBack={() => navigate('main')} onResult={handleResult} />}
        {view === 'promote' && <ActionView mode="promote" moderators={moderators} onBack={() => navigate('main')} onResult={handleResult} onModeratorsChanged={fetchModerators} />}
        {view === 'demote' && <ActionView mode="demote" moderators={moderators} onBack={() => navigate('main')} onResult={handleResult} onModeratorsChanged={fetchModerators} />}
        {view === 'dismiss' && <DismissView moderators={moderators} onBack={() => navigate('main')} onResult={handleResult} onModeratorsChanged={fetchModerators} />}
        {view === 'list' && <ModeratorsListView moderators={moderators} onBack={() => navigate('main')} />}
      </div>
      <ResultNotice notice={notice} onDismiss={() => setNotice(null)} />
    </div>
  );
}
