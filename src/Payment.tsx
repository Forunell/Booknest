import { useEffect, useRef, useState } from 'react';
import { paymentAmount, paymentLabels, type PaymentPlan } from './domain';

export function Payment({ price, plan, onPlan, onConfirm, valid }: { price: number; plan: PaymentPlan; onPlan: (plan: PaymentPlan) => void; onConfirm: () => Promise<void>; valid: boolean }) {
  const [status, setStatus] = useState<'idle' | 'pending' | 'declined' | 'cancelled'>('idle');
  const [outcome, setOutcome] = useState('success'), [error, setError] = useState('');
  const attempt = useRef(0), running = useRef(false);
  useEffect(() => () => { attempt.current++; }, []);
  const amount = paymentAmount(price, plan);
  async function pay() {
    if (running.current) return;
    running.current = true;
    const token = ++attempt.current;
    setError(''); setStatus('pending');
    if (plan !== 'later') await new Promise(resolve => setTimeout(resolve, 1400));
    if (attempt.current !== token) return;
    if (plan !== 'later' && outcome === 'declined') { setStatus('declined'); running.current = false; return; }
    try { await onConfirm(); } catch (e) { setError((e as Error).message); setStatus('idle'); } finally { running.current = false; }
  }
  return <div className="payment-panel">
    <div className="demo-notice"><span aria-hidden="true">◇</span><div><strong>Демонстраційний режим. Реальні кошти не списуються</strong><p>Без банківських карток і платіжних сервісів. Усі операції — симуляція.</p></div></div>
    <div className="payment-options" role="group" aria-label="Спосіб оплати">{(['later', 'deposit', 'full'] as const).map((p, i) => <button key={p} disabled={status === 'pending'} className={`payment-option ${plan === p ? 'selected' : ''}`} aria-pressed={plan === p} onClick={() => { onPlan(p); setStatus('idle'); setError(''); }}><span className="payment-symbol">{['◷', '◈', '◇'][i]}</span><span><strong>{paymentLabels[p]}</strong><small>{['Розрахунок у студії після візиту', 'Зараз — п’ята частина вартості', 'Уся вартість візиту зараз'][i]}{p !== 'later' && ' · симуляція'}</small></span><span className="radio-dot">{plan === p ? '✓' : ''}</span></button>)}</div>
    <dl className="payment-totals"><div><dt>Вартість послуги</dt><dd>{price} ₴</dd></div><div className="payment-due"><dt>Зараз · симуляція</dt><dd>{amount} ₴</dd></div><div><dt>Після відвідування</dt><dd>{Math.round((price - amount) * 100) / 100} ₴</dd></div></dl>
    {plan !== 'later' && <label className="field simulation-control"><span>Результат тестової операції</span><select value={outcome} disabled={status === 'pending'} onChange={e => setOutcome(e.target.value)}><option value="success">Успішна операція</option><option value="declined">Відхилення операції</option></select></label>}
    <div aria-live="polite" className="payment-state">{status === 'pending' && <p><span className="spinner"/> {plan === 'later' ? 'Зберігаємо запис…' : 'Очікування · виконуємо симуляцію…'}</p>}{status === 'declined' && <p className="error">Операцію відхилено. Запис не створено. Спробуйте ще раз або змініть спосіб оплати.</p>}{status === 'cancelled' && <p>Операцію скасовано. Кошти не списані, запис не створено.</p>}{error && <p className="error" role="alert">{error}</p>}</div>
    {!valid && <p className="error" role="alert">Обраний час уже недоступний. Поверніться до кроку «Дата й час».</p>}
    <div className="actions"><button className="primary" disabled={status === 'pending' || !valid} onClick={pay}>{status === 'pending' ? 'Очікування…' : plan === 'later' ? 'Підтвердити демо-запис' : `Симулювати оплату ${amount} ₴`} <span>→</span></button>{status === 'pending' && plan !== 'later' && <button className="secondary" onClick={() => { attempt.current++; running.current = false; setStatus('cancelled'); }}>Скасувати операцію</button>}</div>
  </div>;
}
