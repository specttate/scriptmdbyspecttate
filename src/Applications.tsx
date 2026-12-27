import { useCallback, useEffect, useState } from 'react';
import { gasApi } from './gas-api';
import { Card, useNotice } from './notice';
import { ReasonDialog } from './ReasonDialog';
import { Button } from './ui';

type Item = {
  row: number; status: 'new' | 'review'; time: string; name: string; discordId: string; nick: string;
  vk: string; forum: string; tg: string; answers: [string, string][]; previous: number;
};

export default function Applications() {
  const [items, setItems] = useState<Item[] | null>(null);
  const [rejecting, setRejecting] = useState<Item | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { done, ask, notices } = useNotice();

  const load = useCallback(async () => {
    try { setItems(await gasApi.bi<Item[]>('app-list')); setError(''); }
    catch (e) { setError((e as Error).message); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function decide(a: Item, verdict: 'approve' | 'review' | 'reject', reason = '') {
    setBusy(true); setError('');
    try {
      await gasApi.bi('app-decide', { row: a.row, time: a.time, discordId: a.discordId, verdict, reason });
      setRejecting(null);
      done(verdict === 'approve' ? 'Заявка одобрена' : verdict === 'review' ? 'Взята на рассмотрение' : 'В заявке отказано', a.nick);
      await load();
    } catch (e) { setError((e as Error).message); }
    setBusy(false);
  }
  const link = (label: string, url: string) =>
    /^https?:\/\//i.test(url)
      ? <a className="text-lead underline" href={url} target="_blank" rel="noreferrer">{label}</a>
      : <span>{label}: {url || '—'}</span>;
  const alert = error && <p role="alert" className="px-5 py-2 text-sm text-danger">{error}</p>;

  return (
    <main className="mx-auto h-full max-w-3xl overflow-y-auto p-4 pb-24">
      <header className="mb-4 flex items-center gap-2">
        <h1 className="mr-auto text-xl font-bold">
          Заявки{items && ` · новых ${items.filter((a) => a.status === 'new').length}`}
        </h1>
        <Button disabled={busy} onClick={() => void load()}>Обновить</Button>
      </header>
      {!rejecting && alert}
      {!items && !error && <p>Загрузка…</p>}
      {items?.length === 0 && <p>Новых заявок нет.</p>}
      {items?.map((a) => (
        <Card key={a.row} className={`mb-3 border bg-panel p-3 ${a.status === 'review' ? 'border-[#ff9900]' : 'border-line'}`}>
          <p className={`text-xs font-bold ${a.status === 'review' ? 'text-[#ff9900]' : 'text-accent'}`}>
            {a.status === 'review' ? 'НА РАССМОТРЕНИИ' : 'НОВАЯ'} · {a.time}
          </p>
          <p className="font-bold">{a.nick || 'Без ника'}</p>
          <p className="text-sm text-muted">{a.name} · Discord ID {a.discordId || '—'} · TG {a.tg || '—'}</p>
          {a.previous > 0 && <p className="text-sm text-[#e0af68]">Подавал раньше: {a.previous}</p>}
          <p className="flex flex-wrap gap-3 text-sm">{link('ВК', a.vk)}{link('Форум', a.forum)}</p>
          <details className="my-2 text-sm">
            <summary className="cursor-pointer">Ответы</summary>
            {a.answers.map(([q, v]) => <p key={q} className="mt-2"><span className="text-soft">{q}</span><br />{v}</p>)}
          </details>
          <div className="flex flex-wrap gap-2">
            <Button variant="up" disabled={busy} onClick={() => {
              ask(`Одобрить заявку ${a.nick}?`, () => void decide(a, 'approve'));
            }}>Одобрить</Button>
            {a.status === 'new' && <Button variant="down" disabled={busy} onClick={() => void decide(a, 'review')}>На рассмотрение</Button>}
            <Button variant="danger" disabled={busy} onClick={() => { setError(''); setRejecting(a); }}>Отказать</Button>
          </div>
        </Card>
      ))}
      {rejecting && (
        <ReasonDialog title="Отказ по заявке" nick={rejecting.nick} action="Отказать" busy={busy} error={alert}
          info={`Подана ${rejecting.time}`}
          presets={['Возраст не подходит', 'Мало опыта', 'Неполная анкета', 'Нарушения в прошлом']}
          note="Строка станет красной, причина запишется в таблицу, заявка уйдёт из списка."
          onClose={() => setRejecting(null)}
          onConfirm={(reason) => void decide(rejecting, 'reject', reason)} />
      )}
      {notices}
    </main>
  );
}
