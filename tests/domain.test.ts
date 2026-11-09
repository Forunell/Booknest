import { describe, expect, it } from 'vitest';
import { addDays, cancelBooking, contactSchema, createBooking, dateKey, getSlots, initialState, masterSchema, serviceSchema, stateSchema, type State } from '../src/domain';

const now = new Date('2026-11-03T08:00:00');
const date = '2026-11-04';
const input = { serviceId: 'combo', masterId: 'mark', date, start: 600, name: 'Тестовий Гість', method: 'email' as const, contact: 'guest@example.com', consent: true as const };
function simple(): State { const s = initialState(); s.masters[0].breaks = []; return s; }
describe('availability engine', () => {
  it.each([['beard', 30], ['combo', 60], ['ritual', 90]] as const)('fits %s / %i minutes before closing', (id, duration) => {
    const slots = getSlots(simple(), id, 'mark', date, now);
    expect(slots[0]).toBe(600); expect(slots.at(-1)).toBe(1140 - duration);
    expect(slots.every(t => t + duration <= 1140)).toBe(true);
  });
  it('rejects 18:30 for a 60-minute service closing at 19:00', () => expect(getSlots(simple(), 'combo', 'mark', date, now)).not.toContain(1110));
  it('allows ending exactly at closing: buffer is between visits', () => expect(getSlots(simple(), 'combo', 'mark', date, now)).toContain(1080));
  it('removes overlaps in both directions', () => {
    const { state } = createBooking(simple(), { ...input, start: 690 }, now);
    const slots = getSlots(state, 'combo', 'mark', date, now);
    expect(slots).not.toContain(645); expect(slots).not.toContain(690); expect(slots).not.toContain(735);
  });
  it('enforces 10-minute buffer before and after a booking', () => {
    const { state } = createBooking(simple(), { ...input, start: 690 }, now);
    const slots = getSlots(state, 'combo', 'mark', date, now);
    expect(slots).not.toContain(630); expect(slots).not.toContain(750);
    expect(slots).toContain(615); expect(slots).toContain(765);
  });
  it('respects exact 10-minute buffer on an offset schedule', () => {
    const s = simple(); s.masters[0].start = 595;
    const { state } = createBooking(s, { ...input, start: 595 }, now);
    state.masters[0].start = 665;
    expect(getSlots(state, 'combo', 'mark', date, now)).toContain(665);
  });
  it('blocks service and cleanup crossing a break; allows start at break end', () => {
    const slots = getSlots(initialState(), 'combo', 'mark', date, now);
    expect(slots).not.toContain(780); expect(slots).not.toContain(825); expect(slots).toContain(765); expect(slots).toContain(900);
  });
  it('returns no slots on weekly day off', () => expect(getSlots(simple(), 'combo', 'mark', '2026-11-08', now)).toEqual([]));
  it('allows a different master on the same Sunday', () => expect(getSlots(simple(), 'combo', 'den', '2026-11-08', now).length).toBeGreaterThan(0));
  it('rejects past dates and starts at or before now', () => {
    expect(getSlots(simple(), 'combo', 'mark', '2026-11-02', now)).toEqual([]);
    const slots = getSlots(simple(), 'combo', 'mark', date, new Date(`${date}T10:15:00`));
    expect(slots).not.toContain(600); expect(slots).not.toContain(615); expect(slots).toContain(630);
  });
  it('rejects invalid dates and unknown entities', () => {
    expect(getSlots(simple(), 'combo', 'mark', '2026-02-30', now)).toEqual([]);
    expect(getSlots(simple(), 'missing', 'mark', date, now)).toEqual([]);
    expect(getSlots(simple(), 'combo', 'missing', date, now)).toEqual([]);
  });
  it('rejects duplicate reservations', () => {
    const { state } = createBooking(simple(), input, now);
    expect(() => createBooking(state, input, now)).toThrow('уже недоступний');
  });
  it('cancellation frees the time for a fresh reservation', () => {
    const { state, booking } = createBooking(simple(), input, now);
    const cancelled = cancelBooking(state, booking.id);
    expect(getSlots(cancelled, 'combo', 'mark', date, now)).toContain(600);
    const next = createBooking(cancelled, input, now);
    expect(next.state.bookings).toHaveLength(2); expect(next.booking.id).not.toBe(booking.id);
  });
  it('keeps other masters available at the same time', () => {
    const { state } = createBooking(simple(), input, now);
    expect(getSlots(state, 'combo', 'alex', date, now)).toContain(600);
  });
  it('keeps duration, name and price snapshots after service edits', () => {
    const { state, booking } = createBooking(simple(), input, now);
    state.services.find(s => s.id === 'combo')!.duration = 15;
    expect(booking.duration).toBe(60); expect(booking.price).toBe(800);
    expect(getSlots(state, 'beard', 'mark', date, now)).not.toContain(645);
  });
  it('preserves bookings through JSON storage round trip', () => {
    const { state } = createBooking(simple(), input, now);
    expect(stateSchema.parse(JSON.parse(JSON.stringify(state)))).toEqual(state);
  });
  it('does not mutate the original state', () => {
    const s = simple(); createBooking(s, input, now); expect(s.bookings).toEqual([]);
  });
  it('handles month/year boundaries without UTC day drift', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01'); expect(addDays('2026-03-01', -1)).toBe('2026-02-28'); expect(dateKey(new Date('2026-11-03T00:05:00'))).toBe('2026-11-03');
  });
});
describe('validation', () => {
  it.each(['bad-email', 'person@gmail.com', 'a@evil-example.com', '<script>@example.com'])('rejects contact %s', contact => expect(contactSchema.safeParse({ ...input, contact }).success).toBe(false));
  it.each(['guest@example.com', 'demo@example.org', 'test@example.net'])('accepts reserved example address %s', contact => expect(contactSchema.safeParse({ ...input, contact }).success).toBe(true));
  it('requires a test phone, valid name and explicit demo consent', () => {
    expect(contactSchema.safeParse({ ...input, method: 'phone', contact: '+380000123456' }).success).toBe(true);
    expect(contactSchema.safeParse({ ...input, method: 'phone', contact: '+380671234567' }).success).toBe(false);
    expect(contactSchema.safeParse({ ...input, name: '<img onerror=alert(1)>' }).success).toBe(false);
    expect(contactSchema.safeParse({ ...input, consent: false }).success).toBe(false);
    expect(contactSchema.safeParse({ ...input, name: 'А' }).success).toBe(false);
  });
  it('validates service price and duration', () => {
    const s = initialState().services[0];
    expect(serviceSchema.safeParse({ ...s, duration: 0 }).success).toBe(false);
    expect(serviceSchema.safeParse({ ...s, price: -5 }).success).toBe(false);
    expect(serviceSchema.safeParse({ ...s, duration: 30.5 }).success).toBe(false);
  });
  it('validates work hours and break overlap', () => {
    const m = initialState().masters[0];
    expect(masterSchema.safeParse({ ...m, end: 500 }).success).toBe(false);
    expect(masterSchema.safeParse({ ...m, breaks: [{ start: 500, end: 650 }] }).success).toBe(false);
    expect(masterSchema.safeParse({ ...m, breaks: [{ start: 700, end: 800 }, { start: 750, end: 810 }] }).success).toBe(false);
  });
});
