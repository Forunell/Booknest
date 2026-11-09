import { initialState, stateSchema, type State } from './domain';
export const STORAGE_KEY = 'booknest.demo.v1';
export function readState(): State {
  let raw: string | null;
  try { raw = localStorage.getItem(STORAGE_KEY); } catch { throw new Error('Браузер заборонив локальне сховище. Дозвольте його в налаштуваннях і перезавантажте сторінку.'); }
  if (!raw) return initialState();
  try { return stateSchema.parse(JSON.parse(raw)); } catch { throw new Error('Локальні дані пошкоджені або мають несумісний формат. Можна очистити лише дані BookNest і почати знову.'); }
}
export async function transaction(update: (state: State) => State): Promise<State> {
  const run = () => {
    const next = stateSchema.parse(update(readState()));
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { throw new Error('Не вдалося зберегти дані. Перевірте вільне місце та дозвіл на локальне сховище. Запис не підтверджено.'); }
    window.dispatchEvent(new Event('booknest-change'));
    return next;
  };
  // All writes share one origin-scoped lock, including settings and cancellations.
  if (navigator.locks) return navigator.locks.request(STORAGE_KEY, run);
  throw new Error('Для надійного запису між вкладками потрібен сучасний браузер із Web Locks. Відкрийте локальний сайт у Chrome, Edge або Firefox.');
}
