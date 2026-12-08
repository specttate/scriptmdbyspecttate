import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft, ArrowUpCircle, ArrowDownCircle, ChevronRight, Search, Check,
  UserPlus, UserMinus, Users, Send, MessageCircle, Hash,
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
  text: string;
  bg: string;
  border: string;
}

const POSITIONS: Record<number, PositionInfo> = {
  1: { label: 'Мл. Модератор', color: '#60a5fa', text: '#ffffff', bg: '#1e3a8a', border: '#3b82f6' },
  2: { label: 'Модератор', color: '#22d3ee', text: '#ffffff', bg: '#164e63', border: '#06b6d4' },
  3: { label: 'Ст. Модератор', color: '#f59e0b', text: '#ffffff', bg: '#78350f', border: '#d97706' },
  4: { label: 'Куратор', color: '#f97316', text: '#ffffff', bg: '#7c2d12', border: '#ea580c' },
  5: { label: 'Зам. Гл. Модератора', color: '#ef4444', text: '#ffffff', bg: '#7f1d1d', border: '#dc2626' },
  6: { label: 'Гл. Модератор', color: '#a855f7', text: '#ffffff', bg: '#581c87', border: '#9333ea' },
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

/* ── Matrix background + HUD ── */

interface MatrixDot { x: number; y: number; seed: number }
interface MatrixRipple { x: number; y: number; startedAt: number }

function pseudoRandom(value: number): number {
  const x = Math.sin(value * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

function hexToRgb(hex: string): [number, number, number] {
  const value = hex.replace('#', '');
  return [parseInt(value.slice(0, 2), 16), parseInt(value.slice(2, 4), 16), parseInt(value.slice(4, 6), 16)];
}

/* Passes an element's accent to both the CSS glass styles and the matrix background. */
function accentProps(accent: string) {
  return {
    'data-accent': accent,
    style: { '--accent': accent, '--accent-rgb': hexToRgb(accent).join(', ') } as React.CSSProperties,
  };
}

function MatrixBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const pointer = { x: 0, y: 0, tx: 0, ty: 0, visible: false, color: [255, 255, 255], targetColor: [255, 255, 255] };
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let dots: MatrixDot[] = [];
    let ripples: MatrixRipple[] = [];
    let width = 0, height = 0, dpr = 1, rafId = 0, spacing = 22;

    function setupMatrix() {
      if (!canvas || !ctx) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = width + 'px';
      canvas.style.height = height + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (!pointer.visible) {
        pointer.x = pointer.tx = width / 2;
        pointer.y = pointer.ty = height / 2;
      }

      spacing = width < 600 ? 18 : 22;
      const columns = Math.floor(width / spacing) + 1;
      const rows = Math.floor(height / spacing) + 1;
      const offsetX = (width - (columns - 1) * spacing) / 2;
      const offsetY = (height - (rows - 1) * spacing) / 2;
      dots = [];

      for (let row = 0; row < rows; row += 1) {
        for (let column = 0; column < columns; column += 1) {
          dots.push({
            x: offsetX + column * spacing,
            y: offsetY + row * spacing,
            seed: pseudoRandom(row * 131 + column * 17 + 11),
          });
        }
      }
    }

    function drawGrid() {
      if (!ctx) return;
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.035)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let index = 1; index < 4; index += 1) {
        const x = Math.round((width / 4) * index) + 0.5;
        const y = Math.round((height / 4) * index) + 0.5;
        ctx.moveTo(x, 0); ctx.lineTo(x, height);
        ctx.moveTo(0, y); ctx.lineTo(width, y);
      }
      ctx.stroke();
      ctx.restore();
    }

    function drawCrosshair() {
      if (!ctx || !pointer.visible) return;
      const x = Math.round(pointer.x) + 0.5;
      const y = Math.round(pointer.y) + 0.5;
      const radius = 22;
      const corner = 7;

      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.09)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, 0); ctx.lineTo(x, height);
      ctx.moveTo(0, y); ctx.lineTo(width, y);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.moveTo(x - radius, y - radius + corner); ctx.lineTo(x - radius, y - radius); ctx.lineTo(x - radius + corner, y - radius);
      ctx.moveTo(x + radius - corner, y - radius); ctx.lineTo(x + radius, y - radius); ctx.lineTo(x + radius, y - radius + corner);
      ctx.moveTo(x + radius, y + radius - corner); ctx.lineTo(x + radius, y + radius); ctx.lineTo(x + radius - corner, y + radius);
      ctx.moveTo(x - radius + corner, y + radius); ctx.lineTo(x - radius, y + radius); ctx.lineTo(x - radius, y + radius - corner);
      ctx.stroke();
      ctx.restore();
    }

    function drawMatrix(timestamp: number) {
      if (!ctx) return;
      const time = timestamp / 1000;
      const motionTime = motionQuery.matches ? 0 : time;
      pointer.x += (pointer.tx - pointer.x) * 0.09;
      pointer.y += (pointer.ty - pointer.y) * 0.09;
      pointer.color = pointer.color.map((channel, index) => channel + (pointer.targetColor[index] - channel) * 0.08);
      const tint = pointer.color.map(Math.round).join(',');
      ctx.clearRect(0, 0, width, height);
      drawGrid();

      const originX = width * (0.5 + Math.sin(motionTime * 0.16) * 0.22);
      const originY = height * (0.46 + Math.cos(motionTime * 0.12) * 0.18);
      ripples = ripples.filter((ripple) => time - ripple.startedAt < 2.2);

      dots.forEach((dot) => {
        const originDistance = Math.hypot(dot.x - originX, dot.y - originY);
        const radialWave = Math.pow(Math.max(0, Math.sin(originDistance * 0.026 - motionTime * 1.35)), 12);
        const sweepWave = Math.pow(Math.max(0, Math.sin((dot.x * 0.65 + dot.y) * 0.014 - motionTime * 0.9)), 16);
        const pointerDistance = Math.hypot(dot.x - pointer.x, dot.y - pointer.y);
        const pointerLight = pointer.visible ? Math.pow(Math.max(0, 1 - pointerDistance / 230), 2) : 0;
        let rippleLight = 0;

        ripples.forEach((ripple) => {
          const age = time - ripple.startedAt;
          const distance = Math.hypot(dot.x - ripple.x, dot.y - ripple.y);
          const band = Math.exp(-Math.pow((distance - age * 280) / 38, 2));
          rippleLight = Math.max(rippleLight, band * Math.max(0, 1 - age / 2.2));
        });

        const light = Math.min(1, radialWave * 0.65 + sweepWave * 0.35 + pointerLight + rippleLight);
        const alpha = Math.min(0.95, 0.07 + dot.seed * 0.05 + light * 0.8);
        const size = Math.round(spacing * (0.22 + dot.seed * 0.08 + light * 0.42));
        const x = Math.round(dot.x - size / 2);
        const y = Math.round(dot.y - size / 2);

        if (light > 0.25) {
          const halo = Math.round(size * 1.9);
          ctx.fillStyle = `rgba(${tint},${light * 0.07})`;
          ctx.fillRect(Math.round(dot.x - halo / 2), Math.round(dot.y - halo / 2), halo, halo);
        }
        ctx.fillStyle = `rgba(${tint},${alpha})`;
        ctx.fillRect(x, y, size, size);
      });

      drawCrosshair();
      rafId = requestAnimationFrame(drawMatrix);
    }

    function handlePointer(event: PointerEvent) {
      pointer.tx = event.clientX;
      pointer.ty = event.clientY;
      pointer.visible = true;
      const accent = event.target instanceof Element ? event.target.closest('[data-accent]')?.getAttribute('data-accent') : null;
      pointer.targetColor = accent ? hexToRgb(accent) : [255, 255, 255];
      if (event.type !== 'pointerdown') return;
      ripples.push({ x: event.clientX, y: event.clientY, startedAt: performance.now() / 1000 });
      if (ripples.length > 5) ripples.shift();
    }

    function handleWindowBlur() {
      pointer.visible = false;
    }

    setupMatrix();
    rafId = requestAnimationFrame(drawMatrix);
    window.addEventListener('resize', setupMatrix);
    window.addEventListener('pointermove', handlePointer, { passive: true });
    window.addEventListener('pointerdown', handlePointer, { passive: true });
    window.addEventListener('blur', handleWindowBlur);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', setupMatrix);
      window.removeEventListener('pointermove', handlePointer);
      window.removeEventListener('pointerdown', handlePointer);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, []);

  return <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-0 h-full w-full" aria-hidden="true" />;
}

function HudOverlay() {
  return (
    <div className="pointer-events-none fixed inset-0 z-[1] hidden sm:block" aria-hidden="true">
      <span className="absolute left-5 top-12 h-4 w-4 border-l border-t border-white/10" />
      <span className="absolute right-5 top-12 h-4 w-4 border-r border-t border-white/10" />
      <span className="absolute bottom-12 left-5 h-4 w-4 border-b border-l border-white/10" />
      <span className="absolute bottom-12 right-5 h-4 w-4 border-b border-r border-white/10" />
    </div>
  );
}

function HeaderLens() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activeRef = useRef(false);
  const leaveTimer = useRef<number | undefined>(undefined);

  function activate() {
    window.clearTimeout(leaveTimer.current);
    activeRef.current = true;
  }

  function deactivate() {
    window.clearTimeout(leaveTimer.current);
    leaveTimer.current = window.setTimeout(() => { activeRef.current = false; }, 600);
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = 180, height = 140, centerX = width / 2, centerY = height / 2, lensRadius = 30;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const rings = [
      { radius: 54, squash: 1, tilt: 0, speed: 0.12, count: 48 },
      { radius: 46, squash: 0.38, tilt: 0.5, speed: -0.2, count: 40 },
      { radius: 46, squash: 0.38, tilt: 0.5 + Math.PI / 3, speed: 0.2, count: 40 },
      { radius: 46, squash: 0.38, tilt: 0.5 - Math.PI / 3, speed: -0.2, count: 40 },
    ];
    let emerald = 0, rafId = 0;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Blends white towards emerald (#34d399) while the lens is hovered or touched.
    function tint(channel: number, target: number) {
      return Math.round(channel + (target - channel) * emerald);
    }

    function draw(timestamp: number) {
      if (!ctx) return;
      const time = motionQuery.matches ? 0 : timestamp / 1000;
      emerald += ((activeRef.current ? 1 : 0) - emerald) * 0.12;
      const rim = `rgba(${tint(255, 52)},${tint(255, 211)},${tint(255, 153)},`;
      const lensX = centerX + Math.sin(time * 0.5) * 34 + Math.sin(time * 0.23 + 1) * 6;
      const lensY = centerY + Math.sin(time * 0.4 + 1.3) * 20;
      ctx.clearRect(0, 0, width, height);

      rings.forEach((ring) => {
        for (let index = 0; index < ring.count; index += 1) {
          const angle = (index / ring.count) * Math.PI * 2 + time * ring.speed;
          const along = Math.cos(angle) * ring.radius;
          const across = Math.sin(angle) * ring.radius * ring.squash;
          const dx = centerX + along * Math.cos(ring.tilt) - across * Math.sin(ring.tilt) - lensX;
          const dy = centerY + along * Math.sin(ring.tilt) + across * Math.cos(ring.tilt) - lensY;
          const distance = Math.hypot(dx, dy);
          const inside = distance < lensRadius;
          // Dots seen through the lens spread out from its centre, like light refracted in glass.
          const magnify = inside ? 1 + 0.5 * Math.pow(1 - distance / lensRadius, 2) : 1;
          const depth = ring.squash === 1 ? 1 : 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(angle));
          const alpha = Math.min(1, 0.35 + 0.5 * depth + (inside ? 0.25 : 0));
          // Squares snap to one shared grid so the rings read as pixel art.
          const step = 6;
          const size = index % 6 === 0 ? 5 : 4;
          const x = Math.round((lensX + dx * magnify - size / 2) / step) * step;
          const y = Math.round((lensY + dy * magnify - size / 2) / step) * step;
          ctx.fillStyle = index % 6 === 0 || inside ? `${rim}${alpha})` : `rgba(255,255,255,${alpha})`;
          ctx.fillRect(x, y, size, size);
        }
      });

      const glow = ctx.createRadialGradient(lensX, lensY, lensRadius * 0.8, lensX, lensY, lensRadius * 1.5);
      glow.addColorStop(0, `${rim}0)`);
      glow.addColorStop(0.5, `${rim}${0.22 * emerald})`);
      glow.addColorStop(1, `${rim}0)`);
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(lensX, lensY, lensRadius * 1.5, 0, Math.PI * 2); ctx.fill();

      const glass = ctx.createRadialGradient(lensX - 10, lensY - 12, 4, lensX, lensY, lensRadius);
      glass.addColorStop(0, 'rgba(255,255,255,0.14)');
      glass.addColorStop(0.7, 'rgba(255,255,255,0.03)');
      glass.addColorStop(1, 'rgba(255,255,255,0.1)');
      ctx.fillStyle = glass;
      ctx.beginPath(); ctx.arc(lensX, lensY, lensRadius, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = `${rim}0.55)`;
      ctx.stroke();
      ctx.beginPath(); ctx.arc(lensX, lensY, lensRadius - 4, Math.PI * 1.05, Math.PI * 1.55);
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.stroke();

      rafId = requestAnimationFrame(draw);
    }

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(leaveTimer.current);
    };
  }, []);

  return (
    <canvas ref={canvasRef} width={180} height={140} aria-hidden="true" className="mb-4 h-[140px] w-[180px]"
      onPointerEnter={activate} onPointerDown={activate} onPointerLeave={deactivate} />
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
      <div className="absolute inset-0 bg-black/70 backdrop-blur-md animate-[fadeIn_0.2s_ease]" onClick={onClose} />
      <div className="glass glass-blur relative w-full max-w-lg rounded-2xl bg-[#050505]/85 animate-[slideUp_0.3s_ease]">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <h3 className="text-lg font-semibold text-white">{title}</h3>
          <button onClick={onClose} className="rounded-lg p-1.5 text-white/50 transition-colors hover:bg-white/10 hover:text-white">
            <X size={20} />
          </button>
        </div>
        <div className="p-6">
          <div className="relative mb-4">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
            <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Поиск по нику..." autoFocus
              className="glass-input w-full rounded-xl py-2.5 pl-10 pr-4 text-white placeholder-white/30" />
          </div>
          <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
            {filtered.length === 0 && <p className="py-8 text-center text-sm text-white/40">Ничего не найдено</p>}
            {filtered.map((mod) => {
              const pos = getPositionInfo(mod.position);
              const isSelected = mod.id === selectedId;
              return (
                <button key={mod.id} onClick={() => setSelectedId(mod.id)}
                  className={`glass glass-trigger flex w-full items-center justify-between rounded-xl px-4 py-3 text-left ${isSelected ? 'glass-reveal' : ''}`}>
                  <div className="flex items-center gap-3">
                    <div {...accentProps(pos.color)} className="glass-accent flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold">
                      {mod.nick_name.charAt(0).toUpperCase()}
                    </div>
                    <span className="font-medium text-white">{mod.nick_name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span 
  className="glass-accent rounded-full px-2.5 py-0.5 text-xs font-medium" 
  {...accentProps(pos.color)}
>
  {pos.label}
</span>   
                    {isSelected && <Check size={18} className="glass-tint" />}
                  </div>
                </button>
              );
            })}
          </div>
          <div className="mt-6 flex justify-end gap-3">
            <button onClick={onClose} className="glass glass-trigger rounded-xl px-5 py-2.5 text-sm font-medium text-white/70">Отмена</button>
            <button onClick={() => selected && onPick(selected)} disabled={!selected}
              className="glass glass-trigger glass-primary rounded-xl px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40">Выбрать</button>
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
  const accent = notice.type === 'success' ? '#34d399' : notice.type === 'error' ? '#ef4444' : '#22d3ee';

  return (
    <div className="fixed top-6 right-6 z-[60] animate-[slideInRight_0.3s_ease]">
      <div {...accentProps(accent)} className="glass glass-blur glass-trigger flex items-start gap-3 rounded-xl bg-[#050505]/85 px-5 py-4">
        <Icon size={22} className="glass-tint shrink-0 mt-0.5" />
        <div className="min-w-[200px] max-w-sm">
          <p className="font-semibold text-white">{notice.title}</p>
          <p className="mt-0.5 text-sm text-white/60">{notice.message}</p>
        </div>
        <button onClick={onDismiss} className="ml-2 text-white/30 transition-colors hover:text-white/70">
          <XCircle size={18} />
        </button>
      </div>
    </div>
  );
}

/* ── MainView ── */

function MenuButton({ icon, title, description, accent, onClick }: { icon: React.ReactNode; title: string; description: string; accent: string; onClick: () => void }) {
  return (
    <button onClick={onClick} {...accentProps(accent)}
      className="menu-button flex w-full items-center gap-4 px-5 py-3.5 text-left">
      {icon}
      <span className="min-w-0 flex-1">
        <span className="block font-medium text-white">{title}</span>
        <span className="mt-0.5 block text-sm text-white/50">{description}</span>
      </span>
      <ChevronRight size={18} />
    </button>
  );
}

function MainView({ onNavigate, moderatorCount }: { onNavigate: (view: ViewName) => void; moderatorCount: number }) {
  return (
    <div className="relative z-10 mx-auto flex min-h-screen max-w-5xl flex-col items-center justify-center px-4 py-12">
      <HeaderLens />
      <h1 className="mt-4 text-center text-4xl font-bold tracking-tight text-white sm:text-5xl md:text-6xl">
        Управление<br />
        <span className="bg-gradient-to-r from-white via-white to-white/45 bg-clip-text text-transparent">модераторами</span>
      </h1>
      <p className="mt-5 max-w-xl text-center text-base text-white/50 sm:text-lg">Назначение, повышение, понижение и снятие модераторов. Все в одном месте.</p>
      <div className="relative mt-8 w-full max-w-sm border-y border-white/10 bg-black/20 px-5 py-4 font-hud backdrop-blur-sm">
        <span className="absolute -left-px -top-px h-2 w-2 border-l border-t border-white/40" />
        <span className="absolute -right-px -top-px h-2 w-2 border-r border-t border-white/40" />
        <span className="absolute -bottom-px -left-px h-2 w-2 border-b border-l border-white/40" />
        <span className="absolute -bottom-px -right-px h-2 w-2 border-b border-r border-white/40" />
        <div className="text-[9px] uppercase tracking-[0.18em] text-white/40">ACTIVE_MODERATORS</div>
        <div className="mt-3 text-4xl font-medium leading-none tracking-[-0.08em] text-white">{String(moderatorCount).padStart(2, '0')}</div>
      </div>
      <div className="mt-6 w-full max-w-sm space-y-2">
        <MenuButton icon={<UserPlus size={20} />} title="Назначить" description="Добавить нового модератора в команду" accent="#22d3ee" onClick={() => onNavigate('assign')} />
        <MenuButton icon={<ArrowUpCircle size={20} />} title="Повысить" description="Повысить модератора в должности" accent="#f59e0b" onClick={() => onNavigate('promote')} />
        <MenuButton icon={<ArrowDownCircle size={20} />} title="Понизить" description="Понизить модератора в должности" accent="#f97316" onClick={() => onNavigate('demote')} />
        <MenuButton icon={<UserMinus size={20} />} title="Снять" description="Снять модератора с должности" accent="#ef4444" onClick={() => onNavigate('dismiss')} />
        <MenuButton icon={<Users size={20} />} title="Список модераторов" description="Просмотр всех активных модераторов" accent="#60a5fa" onClick={() => onNavigate('list')} />
      </div>
    </div>
  );
}

/* ── AssignView ── */

function Field({ label, value, onChange, placeholder, required, type = 'text' }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; required?: boolean; type?: string }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-white/70">{label} {required && <span className="text-white/70">*</span>}</label>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        className="glass-input w-full rounded-xl px-4 py-2.5 text-white placeholder-white/25" />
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
    <div {...accentProps('#22d3ee')} className="relative z-10 mx-auto min-h-screen max-w-2xl px-4 py-8">
      <button onClick={onBack} className="glass-link mb-6 flex items-center gap-2 text-sm"><ArrowLeft size={18} />Назад</button>
      <div className="glass-trigger mb-8 flex items-center gap-3">
        <div className="glass-accent flex h-12 w-12 items-center justify-center rounded-xl"><UserPlus size={24} /></div>
        <div><h1 className="text-2xl font-bold text-white">Назначить модератора</h1><p className="text-sm text-white/50">Заполните данные нового модератора</p></div>
      </div>
      <form onSubmit={handleSubmit} className="glass glass-blur space-y-5 rounded-2xl p-6 sm:p-8">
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
          <button type="submit" disabled={submitting || !nickName.trim()}
            className="glass glass-trigger glass-primary flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40">
            <Send size={16} />{submitting ? 'Назначение...' : 'Назначить'}
          </button>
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
  const accent = isPromote ? '#f59e0b' : '#f97316';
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
    <div {...accentProps(accent)} className="relative z-10 mx-auto min-h-screen max-w-2xl px-4 py-8">
      <button onClick={onBack} className="glass-link mb-6 flex items-center gap-2 text-sm"><ArrowLeft size={18} />Назад</button>
      <div className="glass-trigger mb-8 flex items-center gap-3">
        <div className="glass-accent flex h-12 w-12 items-center justify-center rounded-xl"><Icon size={24} /></div>
        <div>
          <h1 className="text-2xl font-bold text-white">{isPromote ? 'Повысить модератора' : 'Понизить модератора'}</h1>
          <p className="text-sm text-white/50">{isPromote ? 'Выберите модератора для повышения' : 'Выберите модератора для понижения'}</p>
        </div>
      </div>
      <div className="glass glass-blur space-y-4 rounded-2xl p-6 sm:p-8">
        {eligible.length === 0 ? (
          <p className="py-12 text-center text-white/40">{isPromote ? 'Нет модераторов, доступных для повышения' : 'Нет модераторов, доступных для понижения'}</p>
        ) : (
          <>
            <button onClick={() => setPickerOpen(true)}
              className="glass glass-trigger flex w-full items-center justify-between rounded-xl px-5 py-4 text-left">
              <div><p className="text-sm text-white/50">{isPromote ? 'Кого повысить?' : 'Кого понизить?'}</p><p className="mt-0.5 font-medium text-white">{selected ? selected.nick_name : 'Выберите модератора'}</p></div>
              <ChevronRight size={20} className="glass-tint" />
            </button>
            {selected && targetPosition && (
              <div className="glass glass-reveal animate-[fadeIn_0.3s_ease] rounded-xl p-5">
                <p className="mb-3 text-sm text-white/50">Изменение должности:</p>
                <div className="flex items-center gap-3">
                  <span {...accentProps(getPositionInfo(selected.position).color)} className="glass-accent rounded-full px-3 py-1 text-sm font-medium">{getPositionInfo(selected.position).label}</span>
                  <ChevronRight size={18} className="text-white/40" />
                  <span {...accentProps(getPositionInfo(targetPosition).color)} className="glass-accent rounded-full px-3 py-1 text-sm font-medium">{getPositionInfo(targetPosition).label}</span>
                </div>
              </div>
            )}
            {selected && (
              <div className="flex justify-end pt-2">
                <button onClick={handleConfirm} disabled={submitting}
                  className="glass glass-trigger glass-primary flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40">
                  {submitting ? 'Выполнение...' : isPromote ? 'Повысить' : 'Понизить'}
                </button>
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
    <div {...accentProps('#ef4444')} className="relative z-10 mx-auto min-h-screen max-w-2xl px-4 py-8">
      <button onClick={onBack} className="glass-link mb-6 flex items-center gap-2 text-sm"><ArrowLeft size={18} />Назад</button>
      <div className="glass-trigger mb-8 flex items-center gap-3">
        <div className="glass-accent flex h-12 w-12 items-center justify-center rounded-xl"><UserMinus size={24} /></div>
        <div><h1 className="text-2xl font-bold text-white">Снять модератора</h1><p className="text-sm text-white/50">Удалить модератора и перенести в архив</p></div>
      </div>
      <div className="glass glass-blur space-y-4 rounded-2xl p-6 sm:p-8">
        {moderators.length === 0 ? (
          <p className="py-12 text-center text-white/40">Нет активных модераторов</p>
        ) : (
          <>
            <button onClick={() => setPickerOpen(true)}
              className="glass glass-trigger flex w-full items-center justify-between rounded-xl px-5 py-4 text-left">
              <div><p className="text-sm text-white/50">Кого снять?</p><p className="mt-0.5 font-medium text-white">{selected ? selected.nick_name : 'Выберите модератора'}</p></div>
              <ChevronRight size={20} className="glass-tint" />
            </button>
            {selected && (
              <div className="glass glass-reveal animate-[fadeIn_0.3s_ease] rounded-xl p-5">
                <div className="mb-3 flex items-center gap-2">
                  <span {...accentProps(getPositionInfo(selected.position).color)} className="glass-accent rounded-full px-3 py-1 text-sm font-medium">{getPositionInfo(selected.position).label}</span>
                </div>
                <label className="mb-1.5 block text-sm font-medium text-white/70">Причина снятия <span className="text-white/70">*</span></label>
                <textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Укажите причину..." rows={3}
                  className="glass-input w-full resize-none rounded-xl px-4 py-2.5 text-white placeholder-white/25" />
              </div>
            )}
            {selected && reason.trim() && (
              <div className="glass flex items-start gap-2 rounded-xl px-4 py-3 text-sm text-white/60">
                <AlertTriangle size={16} className="mt-0.5 shrink-0" /><span>Действие необратимо. Модератор будет перенесён в архив.</span>
              </div>
            )}
            {selected && (
              <div className="flex justify-end pt-2">
                <button onClick={handleConfirm} disabled={submitting || !reason.trim()}
                  className="glass glass-trigger glass-primary flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40">
                  <UserMinus size={16} />{submitting ? 'Снятие...' : 'Снять с должности'}
                </button>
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
    <div className="glass flex items-center gap-2 rounded-lg px-3 py-2">
      <span className="text-white/40">{icon}</span>
      <span className="text-xs text-white/40">{label}:</span>
      <span className="truncate text-sm text-white/80">{value}</span>
    </div>
  );
}

function ModeratorsListView({ moderators, onBack }: { moderators: Moderator[]; onBack: () => void }) {
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const filtered = moderators.filter((m) => m.nick_name.toLowerCase().includes(query.toLowerCase()));

  return (
    <div {...accentProps('#60a5fa')} className="relative z-10 mx-auto min-h-screen max-w-4xl px-4 py-8">
      <button onClick={onBack} className="glass-link mb-6 flex items-center gap-2 text-sm"><ArrowLeft size={18} />Назад</button>
      <div className="glass-trigger mb-8 flex items-center gap-3">
        <div className="glass-accent flex h-12 w-12 items-center justify-center rounded-xl"><Users size={24} /></div>
        <div><h1 className="text-2xl font-bold text-white">Список модераторов</h1><p className="text-sm text-white/50">Всего: {moderators.length}</p></div>
      </div>
      <div className="relative mb-6">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
        <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Поиск по нику..."
          className="glass-input w-full rounded-xl py-2.5 pl-10 pr-4 text-white placeholder-white/30" />
      </div>
      {filtered.length === 0 ? (
        <div className="glass rounded-2xl py-16 text-center">
          <Users size={48} className="mx-auto mb-3 text-white/20" />
          <p className="text-white/40">{moderators.length === 0 ? 'Список модераторов пуст' : 'Ничего не найдено'}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((mod) => {
            const pos = getPositionInfo(mod.position);
            const isExpanded = expandedId === mod.id;
            return (
              <div key={mod.id} className={`glass glass-trigger overflow-hidden rounded-2xl ${isExpanded ? 'glass-reveal' : ''}`}>
                <button onClick={() => setExpandedId(isExpanded ? null : mod.id)} className="flex w-full items-center justify-between px-5 py-4 text-left">
                  <div className="flex items-center gap-3">
                    <div {...accentProps(pos.color)} className="glass-accent flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold">{mod.nick_name.charAt(0).toUpperCase()}</div>
                    <div><p className="font-semibold text-white">{mod.nick_name}</p><p className="text-xs text-white/40">Назначен: {formatDate(mod.created_at)}</p></div>
                  </div>
                  <span 
  className="glass-accent rounded-full px-3 py-1 text-xs font-medium" 
  {...accentProps(pos.color)}
>
  {pos.label}
</span>
                </button>
                {isExpanded && (
                  <div className="animate-[fadeIn_0.2s_ease] border-t border-white/10 px-5 py-4">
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
    <div className="relative min-h-screen overflow-x-hidden bg-[#050505] text-white">
      <MatrixBackground />
      <HudOverlay />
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
