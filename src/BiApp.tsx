import { useCallback, useEffect, useState } from 'react';
import { gasApi } from './gas-api';
import { Card, useNotice } from './notice';
import { ReasonDialog } from './ReasonDialog';
import { Button, Field, Modal } from './ui';

type Mod = { nickName: string; senior: boolean; warnings: string; date: string; vk: string; forum: string; discordId: string; tg: string };
const EMPTY = { nickName: '', discordId: '', tg: '', vk: '', forum: '' };
const LABELS = { nickName: 'Ник', discordId: 'Discord ID', tg: 'Telegram', vk: 'ВК', forum: 'Форум' };
const DONE: Record<string, string> = {
  'bi-assign': 'Модератор назначен', 'bi-update': 'Данные сохранены',
  'bi-position': 'Должность изменена', 'bi-dismiss': 'Модератор снят',
};
const HINTS = { nickName: 'Nick_Name', discordId: '17–19 цифр', tg: '@username', vk: 'https://vk.com/…', forum: 'https://forum…' };
type Dialog = { kind: 'form'; mod?: Mod } | { kind: 'dismiss'; mod: Mod } | null;

export default function BiApp() {
  const [mods, setMods] = useState<Mod[] | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [f, setF] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { done, ask, notices } = useNotice();

  const load = useCallback(async () => {
    try { setMods(await gasApi.bi<Mod[]>('bi-list')); setError(''); }
    catch (e) { setError((e as Error).message); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function run(action: string, data: object) {
    setBusy(true); setError('');
    try { await gasApi.bi(action, data); setDialog(null); done(DONE[action]); await load(); }
    catch (e) { setError((e as Error).message); }
    setBusy(false);
  }
  function openForm(mod?: Mod) {
    setF(mod ? { nickName: mod.nickName, discordId: mod.discordId, tg: mod.tg, vk: mod.vk, forum: mod.forum } : EMPTY);
    setError(''); setDialog({ kind: 'form', mod });
  }
  const idOk = !f.discordId || /^\d{15,22}$/.test(f.discordId.trim()) || (dialog?.kind === 'form' && f.discordId === dialog.mod?.discordId);
  const alert = error && <p role="alert" className="px-5 py-2 text-sm text-red-400">{error}</p>;

  return (
    <main className="mx-auto h-full max-w-3xl overflow-y-auto p-4 pb-24">
      <header className="mb-4 flex items-center gap-2">
        <h1 className="mr-auto text-xl font-bold">Модерация БИ</h1>
        <Button onClick={() => void load()}>Обновить</Button>
        <Button variant="primary" onClick={() => openForm()}>Назначить</Button>
      </header>
      {!dialog && alert}
      {!mods && !error && <p>Загрузка…</p>}
      {mods && [true, false].map((senior) => (
        <section key={String(senior)} className="mb-6">
          <h2 className="sec mb-2 font-semibold">{senior ? 'Старшие модераторы' : 'Модераторы'}</h2>
          {mods.filter((m) => m.senior === senior).map((m) => (
            <Card key={m.nickName} className="mb-2 rounded-xl border border-line p-3">
              <p className="font-semibold">{m.nickName}</p>
              <p className="mb-2 text-sm opacity-70">
                Выговоры: {m.warnings || '—'} · с {m.date ? m.date.split('-').reverse().join('.') : '—'}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button variant={senior ? 'down' : 'up'} disabled={busy} onClick={() => {
                  ask(`${senior ? 'Понизить' : 'Повысить'} ${m.nickName}: ${senior ? 'СМ → М' : 'М → СМ'}`, () => void run('bi-position', { nickName: m.nickName, direction: senior ? 'down' : 'up' }));
                }}>{senior ? 'Понизить' : 'Повысить'}</Button>
                <Button onClick={() => openForm(m)}>Редактировать</Button>
                <Button variant="danger" onClick={() => { setError(''); setDialog({ kind: 'dismiss', mod: m }); }}>Снять</Button>
              </div>
            </Card>
          ))}
        </section>
      ))}

      {dialog?.kind === 'form' && (
        <Modal title={dialog.mod ? 'Редактирование' : 'Назначение в БИ'}
          subtitle={dialog.mod?.nickName ?? 'Новый модератор получит должность «М»'} onClose={() => setDialog(null)} width="max-w-xl">
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            {(Object.keys(LABELS) as (keyof typeof EMPTY)[]).map((k) => (
              <Field key={k} label={LABELS[k]} value={f[k]} required={k === 'nickName'} placeholder={HINTS[k]}
                onChange={(v: string) => setF((p) => ({ ...p, [k]: v }))}
                error={k === 'discordId' && !idOk ? 'Discord ID — это 17–19 цифр' : null} />
            ))}
          </div>
          {alert}
          <footer className="flex justify-end gap-2 border-t border-line p-4">
            <Button variant="ghost" onClick={() => setDialog(null)}>Отмена</Button>
            <Button variant="primary" disabled={busy || !f.nickName.trim() || !idOk}
              onClick={() => void run(dialog.mod ? 'bi-update' : 'bi-assign', { ...f, originalNick: dialog.mod?.nickName })}>
              {busy ? 'Сохраняем…' : dialog.mod ? 'Сохранить' : 'Назначить'}
            </Button>
          </footer>
        </Modal>
      )}
      {dialog?.kind === 'dismiss' && (
        <ReasonDialog title="Снятие из БИ" nick={dialog.mod.nickName} action="Снять с должности" busy={busy} error={alert}
          info={`${dialog.mod.senior ? 'Старший модератор' : 'Модератор'} · выговоры ${dialog.mod.warnings || '—'}`}
          presets={['ПСЖ', 'Неактив', 'Нарушение правил', 'Неадекватное поведение', 'Потеря доверия']}
          note="Запись уйдёт в реестр снятия с направлением «БИ», а строка на листе освободится."
          onClose={() => setDialog(null)}
          onConfirm={(reason) => void run('bi-dismiss', { nickName: dialog.mod.nickName, reason })} />
      )}
      {notices}
    </main>
  );
}
