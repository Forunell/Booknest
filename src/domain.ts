import { z } from 'zod';

export const BUFFER = 10;
export const STEP = 15;
export function dateKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
export function addDays(key: string, days: number): string {
  const d = new Date(`${key}T12:00:00`); d.setDate(d.getDate() + days); return dateKey(d);
}
export function clock(minutes: number): string { return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`; }
export function minutes(value: string): number { const [h, m] = value.split(':').map(Number); return h * 60 + m; }
export function prettyDate(key: string, short = false): string { return new Intl.DateTimeFormat('uk-UA', { day: 'numeric', month: short ? 'short' : 'long', weekday: short ? undefined : 'long' }).format(new Date(`${key}T12:00:00`)); }
const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v => !Number.isNaN(new Date(`${v}T12:00:00`).getTime()) && dateKey(new Date(`${v}T12:00:00`)) === v);
const minuteSchema = z.number().int().min(0).max(1440);
const intervalSchema = z.object({ start: minuteSchema, end: minuteSchema }).refine(v => v.end > v.start);
export const serviceSchema = z.object({ id: z.string().min(1), name: z.string().trim().min(2).max(60), description: z.string().trim().min(2).max(150), duration: z.number().int().min(15).max(180), price: z.number().int().min(0).max(10000), icon: z.number().int().min(0).max(5) });
export const masterSchema = z.object({ id: z.string(), name: z.string(), role: z.string(), note: z.string(), color: z.string(), daysOff: z.array(z.number().int().min(0).max(6)), start: minuteSchema, end: minuteSchema, breaks: z.array(intervalSchema) }).superRefine((m, ctx) => {
  if (m.end <= m.start || m.breaks.some(b => b.start < m.start || b.end > m.end)) ctx.addIssue({ code: 'custom', message: 'Перевірте години роботи та перерви.' });
  if (m.breaks.some((b, i) => m.breaks.slice(i + 1).some(c => b.start < c.end && b.end > c.start))) ctx.addIssue({ code: 'custom', message: 'Перерви не мають перетинатися.' });
});
export const contactSchema = z.object({ name: z.string().trim().min(2, 'Вкажіть щонайменше 2 символи.').max(60).regex(/^[\p{L}\s’'-]+$/u, 'Використовуйте літери, пробіли або дефіс.'), method: z.enum(['email', 'phone']), contact: z.string().trim().max(100), consent: z.literal(true, { errorMap: () => ({ message: 'Підтвердьте використання вигаданих даних.' }) }) }).superRefine((v, ctx) => {
  if (v.method === 'email' && !/^[a-z0-9._%+-]+@example\.(com|org|net)$/i.test(v.contact)) ctx.addIssue({ code: 'custom', path: ['contact'], message: 'Для демо використайте адресу на example.com, example.org або example.net.' });
  if (v.method === 'phone' && !/^\+380000\d{6}$/.test(v.contact.replace(/[\s()-]/g, ''))) ctx.addIssue({ code: 'custom', path: ['contact'], message: 'Тестовий формат: +380000123456 (префікс +380000).' });
});
export const paymentPlanSchema = z.enum(['later', 'deposit', 'full']);
export type PaymentPlan = z.infer<typeof paymentPlanSchema>;
export function paymentAmount(price: number, plan: PaymentPlan): number { return plan === 'later' ? 0 : plan === 'deposit' ? Math.round(price * 20) / 100 : price; }
export const paymentLabels: Record<PaymentPlan, string> = { later: 'Після відвідування', deposit: 'Передоплата 20%', full: 'Повна оплата' };
const bookingSchema = z.object({ id: z.string(), masterId: z.string(), serviceId: z.string(), serviceName: z.string(), duration: z.number().int().positive(), price: z.number().nonnegative(), date: dateSchema, start: minuteSchema, name: z.string(), method: z.enum(['email', 'phone']), contact: z.string(), status: z.enum(['active', 'cancelled']), createdAt: z.string(), payment: z.object({ plan: paymentPlanSchema, amount: z.number().nonnegative(), status: z.enum(['pay_later', 'paid', 'refunded']) }).optional() });
export const stateSchema = z.object({ version: z.literal(1), services: z.array(serviceSchema).length(6), masters: z.array(masterSchema).length(3), bookings: z.array(bookingSchema) });
export type Service = z.infer<typeof serviceSchema>;
export type Master = z.infer<typeof masterSchema>;
export type Booking = z.infer<typeof bookingSchema>;
export type State = z.infer<typeof stateSchema>;
export type Contact = z.input<typeof contactSchema>;

export function initialState(): State {
  return { version: 1, services: [
    { id: 'cut', name: 'Чоловіча стрижка', description: 'Форма, що пасує саме вам. Миття та укладання включено.', duration: 45, price: 550, icon: 0 },
    { id: 'beard', name: 'Моделювання бороди', description: 'Чіткі лінії, природна форма та догляд за бородою.', duration: 30, price: 350, icon: 1 },
    { id: 'combo', name: 'Стрижка + борода', description: 'Цілісний образ і трохи більше часу для себе.', duration: 60, price: 800, icon: 2 },
    { id: 'shave', name: 'Королівське гоління', description: 'Теплий рушник, гладке гоління та заспокійливий догляд.', duration: 45, price: 450, icon: 3 },
    { id: 'express', name: 'Стрижка машинкою', description: 'Лаконічна довжина, чисті контури та легкість.', duration: 30, price: 300, icon: 4 },
    { id: 'ritual', name: 'Повний ритуал', description: 'Стрижка, борода та комплексний догляд. Без поспіху.', duration: 90, price: 1100, icon: 5 },
  ], masters: [
    { id: 'mark', name: 'Марко', role: 'Барбер · класика та фейди', note: 'Увага до деталей і вашого стилю.', color: '#e6d9c7', daysOff: [0], start: 600, end: 1140, breaks: [{ start: 840, end: 900 }] },
    { id: 'alex', name: 'Олексій', role: 'Барбер · борода та форма', note: 'Чіткі лінії, спокійна атмосфера.', color: '#d5dfd4', daysOff: [0, 1], start: 540, end: 1080, breaks: [{ start: 780, end: 825 }] },
    { id: 'den', name: 'Денис', role: 'Барбер · сучасні стрижки', note: 'Свіжий погляд на звичний образ.', color: '#e6d5cf', daysOff: [1], start: 660, end: 1200, breaks: [{ start: 900, end: 945 }] },
  ], bookings: [] };
}

export function getSlots(state: State, serviceId: string, masterId: string, date: string, now = new Date()): number[] {
  const service = state.services.find(s => s.id === serviceId), master = state.masters.find(m => m.id === masterId);
  if (!service || !master || !dateSchema.safeParse(date).success || date < dateKey(now) || master.daysOff.includes(new Date(`${date}T12:00:00`).getDay())) return [];
  const busy = state.bookings.filter(b => b.status === 'active' && b.masterId === masterId && b.date === date);
  const slots: number[] = [];
  for (let start = master.start; start + service.duration <= master.end; start += STEP) {
    const end = start + service.duration;
    if (new Date(`${date}T${clock(start)}:00`) <= now) continue;
    if (master.breaks.some(b => start < b.end && end + BUFFER > b.start)) continue;
    if (busy.some(b => start < b.start + b.duration + BUFFER && end + BUFFER > b.start)) continue;
    slots.push(start);
  }
  return slots;
}
export function createBooking(state: State, input: Contact & { serviceId: string; masterId: string; date: string; start: number; paymentPlan?: PaymentPlan }, now = new Date()): { state: State; booking: Booking } {
  const contact = contactSchema.parse(input);
  if (!getSlots(state, input.serviceId, input.masterId, input.date, now).includes(input.start)) throw new Error('Цей час уже недоступний. Оберіть інший слот.');
  const service = state.services.find(s => s.id === input.serviceId)!;
  const booking: Booking = { id: `BN-${crypto.randomUUID().replaceAll('-', '').slice(0, 12).toUpperCase()}`, serviceId: service.id, serviceName: service.name, duration: service.duration, price: service.price, masterId: input.masterId, date: input.date, start: input.start, name: contact.name, method: contact.method, contact: contact.contact, status: 'active', createdAt: now.toISOString() };
  const plan = paymentPlanSchema.parse(input.paymentPlan ?? 'later');
  booking.payment = { plan, amount: paymentAmount(service.price, plan), status: plan === 'later' ? 'pay_later' : 'paid' };
  return { state: { ...state, bookings: [...state.bookings, booking] }, booking };
}
export function cancelBooking(state: State, id: string): State { return { ...state, bookings: state.bookings.map(b => b.id === id ? { ...b, status: 'cancelled' as const, payment: b.payment?.status === 'paid' ? { ...b.payment, status: 'refunded' as const } : b.payment } : b) }; }

// Keep the original service duration and price when an existing visit is moved.
export function rescheduleSlots(state: State, booking: Booking, masterId: string, date: string, now = new Date()): number[] {
  return getSlots({ ...state, services: state.services.map(s => s.id === booking.serviceId ? { ...s, duration: booking.duration } : s), bookings: state.bookings.filter(b => b.id !== booking.id) }, booking.serviceId, masterId, date, now);
}
export function rescheduleBooking(state: State, id: string, masterId: string, date: string, start: number, now = new Date()): State {
  const booking = state.bookings.find(b => b.id === id);
  if (!booking || booking.status !== 'active' || new Date(`${booking.date}T${clock(booking.start)}:00`) <= now) throw new Error('Цей запис уже не можна перенести.');
  if (!rescheduleSlots(state, booking, masterId, date, now).includes(start)) throw new Error('Цей час уже недоступний. Оберіть інший слот.');
  return { ...state, bookings: state.bookings.map(b => b.id === id ? { ...b, masterId, date, start } : b) };
}
