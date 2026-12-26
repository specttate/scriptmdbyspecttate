import { useEffect, useId, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useExitRef } from './motion';
import { RANKS, avatarHue, rankOf } from './lib';

export const FOCUS =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70 focus-visible:ring-offset-2 focus-visible:ring-offset-app';

export const INPUT =
  `w-full rounded-lg border border-line bg-app/60 px-3.5 py-2.5 text-content placeholder:text-soft transition-colors hover:border-line-strong focus:border-accent/60 ${FOCUS}`;

/* ── Button ── */

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'up' | 'down';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-accent text-accent-ink hover:bg-accent/90 border border-transparent',
  secondary: 'border border-lead/50 bg-lead/10 text-lead hover:bg-lead/20',
  up: 'border border-ok/50 bg-ok/10 text-ok hover:bg-ok/20',
  down: 'border border-[#e0af68]/50 bg-[#e0af68]/10 text-[#e0af68] hover:bg-[#e0af68]/20',
  danger: 'border border-danger/40 bg-danger/10 text-danger hover:bg-danger/20',
  ghost: 'border border-transparent text-muted hover:bg-raised hover:text-content',
};

export function Button({
  variant = 'secondary',
  className = '',
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${FOCUS} ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}

/* ── Field ── */

export function Field({
  label,
  value,
  onChange,
  placeholder,
  required,
  hint,
  error,
  mono,
  inputMode,
  autoFocus,
  type = 'text',
  max,
  readOnly,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  required?: boolean;
  hint?: string;
  error?: string | null;
  mono?: boolean;
  inputMode?: 'text' | 'numeric';
  autoFocus?: boolean;
  type?: 'text' | 'date';
  max?: string;
  readOnly?: boolean;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 flex items-baseline justify-between text-[13px] font-medium text-muted">
        <span>
          {label}
          {required && <span className="ml-0.5 text-accent">*</span>}
        </span>
        {hint && !error && <span className="text-xs font-normal text-soft">{hint}</span>}
      </label>
      <input
        id={id}
        type={type}
        max={max}
        readOnly={readOnly}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        inputMode={inputMode}
        autoFocus={autoFocus}
        aria-invalid={!!error}
        autoComplete="off"
        className={`${INPUT} ${mono ? 'font-mono text-[13.5px]' : ''} ${error ? 'border-danger/60' : ''}`}
      />
      {error && <p className="mt-1.5 text-xs text-danger">{error}</p>}
    </div>
  );
}

/* ── Rank visuals ── */

/** Цвет должности в формате «R G B»: у руководства свой у каждой, остальные спокойные. */
export function rankColor(level: number): string {
  return level >= 6 ? '255 196 77' : level === 5 ? '192 148 255' : level === 4 ? '92 200 255' : '150 162 184';
}

export function Pips({ level, className = '' }: { level: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-[3px] ${className}`} aria-hidden="true">
      {RANKS.map((r) => (
        <span
          key={r.level}
          className={`h-3.5 w-[5px] rounded-[1.5px] ${r.level <= level ? '' : 'bg-line-strong/60'}`}
          style={r.level <= level ? { background: `rgb(${rankColor(level)})` } : undefined}
        />
      ))}
    </span>
  );
}

export function RankTag({ level }: { level: number }) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
      <Pips level={level} />
      <span className="text-sm" style={level >= 4 ? { color: `rgb(${rankColor(level)})` } : undefined}>{rankOf(level).label}</span>
    </span>
  );
}

export function Avatar({ nick, size = 36 }: { nick: string; size?: number }) {
  const hue = avatarHue(nick);
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-lg font-semibold uppercase"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.4,
        background: `hsl(${hue} 22% 20%)`,
        color: `hsl(${hue} 45% 78%)`,
        border: `1px solid hsl(${hue} 20% 28%)`,
      }}
      aria-hidden="true"
    >
      {nick.trim().charAt(0) || '?'}
    </span>
  );
}

/* ── Modal ── */

export function Modal({
  title,
  subtitle,
  onClose,
  children,
  width = 'max-w-lg',
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  width?: string;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  const root = useExitRef<HTMLDivElement>();

  return (
    <div ref={root} className="fixed inset-0 z-50 flex items-end justify-center pb-[var(--vis-bottom,0px)] sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 animate-fade bg-black/70" onClick={onClose} />
      <div
        className={`relative flex max-h-[calc(92dvh-var(--vis-bottom,0px))] w-full ${width} animate-sheet flex-col overflow-hidden rounded-t-2xl border border-line bg-panel shadow-2xl sm:rounded-2xl`}
      >
        <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
            {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            aria-label="Закрыть"
            className={`-mr-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-soft transition-colors hover:bg-raised hover:text-content ${FOCUS}`}
          >
            <X size={18} />
          </button>
        </header>
        <div className="min-h-0 overflow-y-auto overscroll-contain">{children}</div>
      </div>
    </div>
  );
}

/* ── Toasts ── */

export interface Toast {
  id: number;
  type: 'success' | 'error' | 'info';
  title: string;
  message?: string;
}

function ToastItem({ toast, onDismiss }: { toast: Toast; onDismiss: (id: number) => void }) {
  useEffect(() => {
    const t = setTimeout(() => onDismiss(toast.id), toast.type === 'error' ? 7000 : 4200);
    return () => clearTimeout(t);
  }, [toast, onDismiss]);

  const box = useExitRef<HTMLDivElement>('translateX(24px)');
  const Icon = toast.type === 'success' ? CheckCircle2 : toast.type === 'error' ? XCircle : Info;
  const tone = toast.type === 'success' ? 'text-ok' : toast.type === 'error' ? 'text-danger' : 'text-accent';

  return (
    <div ref={box} className="pointer-events-auto flex w-full max-w-sm animate-toast items-start gap-3 rounded-xl border border-line-strong bg-raised px-4 py-3 shadow-xl">
      <Icon size={19} className={`mt-0.5 shrink-0 ${tone}`} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{toast.title}</p>
        {toast.message && <p className="mt-0.5 break-words text-[13px] text-muted">{toast.message}</p>}
      </div>
      <button
        onClick={() => onDismiss(toast.id)}
        aria-label="Закрыть уведомление"
        className={`-mr-1 rounded p-1 text-soft hover:text-content ${FOCUS}`}
      >
        <X size={15} />
      </button>
    </div>
  );
}

export function Toasts({ toasts, onDismiss }: { toasts: Toast[]; onDismiss: (id: number) => void }) {
  return (
    <div
      className="pointer-events-none fixed inset-x-3 bottom-[calc(0.75rem+var(--vis-bottom,0px))] z-[70] flex flex-col items-end gap-2 sm:inset-x-auto sm:bottom-[calc(1.25rem+var(--vis-bottom,0px))] sm:right-5"
      aria-live="polite"
    >
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} onDismiss={onDismiss} />
      ))}
    </div>
  );
}
