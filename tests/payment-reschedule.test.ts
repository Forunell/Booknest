import { describe, expect, it } from 'vitest';
import { cancelBooking, createBooking, getSlots, initialState, paymentAmount, rescheduleBooking, rescheduleSlots, stateSchema } from '../src/domain';
const now = new Date('2026-11-03T08:00:00');
const input = { serviceId: 'cut', masterId: 'mark', date: '2026-11-04', start: 600, name: 'Тестовий Гість', method: 'email' as const, contact: 'guest@example.com', consent: true as const };
describe('demo payments', () => {
  it.each([['later', 0], ['deposit', 110], ['full', 550]] as const)('%s calculates and persists amount %i', (plan, amount) => {
    const { booking, state } = createBooking(initialState(), { ...input, paymentPlan: plan }, now);
    expect(booking.payment).toEqual({ plan, amount, status: plan === 'later' ? 'pay_later' : 'paid' });
    expect(stateSchema.parse(JSON.parse(JSON.stringify(state))).bookings[0].payment).toEqual(booking.payment);
  });
  it('rounds fractional deposits to cents and allows free services', () => {
    expect(paymentAmount(553, 'deposit')).toBe(110.6);
    expect(paymentAmount(0, 'full')).toBe(0);
  });
  it('keeps existing version 1 bookings without payment data', () => {
    const { state } = createBooking(initialState(), input, now);
    delete state.bookings[0].payment;
    expect(stateSchema.parse(state).bookings[0].price).toBe(550);
  });
  it('simulates a refund exactly once and frees the slot', () => {
    const { state, booking } = createBooking(initialState(), { ...input, paymentPlan: 'deposit' }, now);
    const cancelled = cancelBooking(cancelBooking(state, booking.id), booking.id);
    expect(cancelled.bookings[0].payment).toEqual({ plan: 'deposit', amount: 110, status: 'refunded' });
    expect(getSlots(cancelled, 'cut', 'mark', input.date, now)).toContain(600);
  });
});
describe('rescheduling', () => {
  it('moves date and master, keeps id, price and payment, and frees old slot', () => {
    const { state, booking } = createBooking(initialState(), { ...input, paymentPlan: 'full' }, now);
    const next = rescheduleBooking(state, booking.id, 'alex', '2026-11-05', 600, now);
    expect(next.bookings[0]).toEqual({ ...booking, masterId: 'alex', date: '2026-11-05' });
    expect(getSlots(next, 'cut', 'mark', input.date, now)).toContain(600);
    expect(getSlots(next, 'cut', 'alex', '2026-11-05', now)).not.toContain(600);
    expect(state.bookings[0]).toEqual(booking);
  });
  it('does not collide with its own reservation', () => {
    const { state, booking } = createBooking(initialState(), input, now);
    expect(rescheduleSlots(state, booking, 'mark', input.date, now)).toContain(600);
  });
  it('rejects a competing booking without losing the old reservation', () => {
    const { state, booking } = createBooking(initialState(), input, now);
    const other = createBooking(state, { ...input, start: 720 }, now);
    expect(() => rescheduleBooking(other.state, booking.id, 'mark', input.date, 720, now)).toThrow('недоступний');
    expect(other.state.bookings[0].start).toBe(600);
  });
  it('checks original duration even after service edits', () => {
    const { state, booking } = createBooking(initialState(), { ...input, serviceId: 'ritual' }, now);
    state.services.find(s => s.id === 'ritual')!.duration = 15;
    state.services.find(s => s.id === 'ritual')!.price = 10;
    expect(rescheduleSlots(state, booking, 'mark', input.date, now)).not.toContain(1110);
    const moved = rescheduleBooking(state, booking.id, 'mark', input.date, 1020, now).bookings[0];
    expect(moved.duration).toBe(90); expect(moved.price).toBe(1100);
  });
  it('rejects cancelled, past, missing bookings and unavailable dates', () => {
    const { state, booking } = createBooking(initialState(), input, now);
    expect(() => rescheduleBooking(cancelBooking(state, booking.id), booking.id, 'alex', input.date, 600, now)).toThrow();
    expect(() => rescheduleBooking(state, booking.id, 'alex', input.date, 600, new Date('2026-11-05'))).toThrow();
    expect(() => rescheduleBooking(state, 'missing', 'mark', input.date, 600, now)).toThrow();
    expect(() => rescheduleBooking(state, booking.id, 'mark', '2026-11-08', 600, now)).toThrow();
  });
});
