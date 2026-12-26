import { useCallback, useState, type ReactNode } from 'react';
import { useExitRef } from './motion';
import { Button, Modal, Toasts, type Toast } from './ui';

export function Card({ className, children }: { className: string; children: ReactNode }) {
  const ref = useExitRef<HTMLElement>('scale(.96)');
  return <article ref={ref} className={`animate-rise ${className}`}>{children}</article>;
}

/** Уведомления об успехе и окно «Вы уверены?» вместо системного. */
export function useNotice() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [question, setQuestion] = useState<{ text: string; yes: () => void } | null>(null);
  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const done = (title: string, message?: string) =>
    setToasts((t) => [...t, { id: Date.now(), type: 'success', title, message }]);
  const ask = (text: string, yes: () => void) => setQuestion({ text, yes });
  const notices = (
    <>
      {question && (
        <Modal title="Подтверждение" subtitle={question.text} onClose={() => setQuestion(null)}>
          <div className="flex justify-end gap-2 p-5">
            <Button variant="ghost" onClick={() => setQuestion(null)}>Отмена</Button>
            <Button variant="primary" onClick={() => { setQuestion(null); question.yes(); }}>Да</Button>
          </div>
        </Modal>
      )}
      <Toasts toasts={toasts} onDismiss={dismiss} />
    </>
  );
  return { done, ask, notices };
}
