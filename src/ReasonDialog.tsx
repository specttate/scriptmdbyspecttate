import { useState, type ReactNode } from 'react';
import { TriangleAlert } from 'lucide-react';
import { Avatar, Button, INPUT, Modal } from './ui';

/** Общее окно для действий с причиной: снятие из БИ и отказ по заявке. */
export function ReasonDialog({ title, nick, info, presets, note, action, busy, error, onClose, onConfirm }: {
  title: string; nick: string; info: string; presets: string[]; note: ReactNode; action: string;
  busy: boolean; error: ReactNode; onClose: () => void; onConfirm: (reason: string) => void;
}) {
  const [reason, setReason] = useState('');
  return (
    <Modal title={title} onClose={onClose}>
      <div className="space-y-4 p-5">
        <div className="flex items-center gap-3 border border-line bg-app/50 p-3">
          <Avatar nick={nick || '?'} />
          <div className="min-w-0">
            <p className="truncate font-semibold">{nick || 'Без ника'}</p>
            <p className="text-xs text-muted">{info}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {presets.map((p) => (
            <button key={p} type="button" onClick={() => setReason(p)} aria-pressed={reason === p}
              className={`border px-2.5 py-1 text-xs ${reason === p ? 'border-danger bg-danger/10 text-danger' : 'border-line text-muted'}`}>
              {p}
            </button>
          ))}
        </div>
        <textarea aria-label="Причина" rows={3} value={reason} onChange={(e) => setReason(e.target.value)}
          placeholder="Причина: выберите выше или напишите свою" className={`${INPUT} resize-none`} />
        <p className="flex gap-2 border border-danger/30 bg-danger/10 p-3 text-xs text-muted">
          <TriangleAlert size={16} className="shrink-0 text-danger" /><span>{note}</span>
        </p>
      </div>
      {error}
      <footer className="flex justify-end gap-2 border-t border-line p-4">
        <Button variant="ghost" onClick={onClose}>Отмена</Button>
        <Button variant="danger" disabled={busy || !reason.trim()} onClick={() => onConfirm(reason.trim())}>
          {busy ? 'Подождите…' : action}
        </Button>
      </footer>
    </Modal>
  );
}
