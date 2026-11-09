import { test, expect, type Page } from '@playwright/test';
const fixed = new Date('2026-11-03T06:00:00Z');
async function start(page: Page) { await page.clock.install({ time: fixed }); await page.goto('/'); }
async function chooseTime(page: Page) {
  await page.getByRole('button', { name: /Стрижка \+ борода/ }).click();
  await page.getByRole('button', { name: /Продовжити/ }).click();
  await page.getByRole('button', { name: /Марко/ }).click();
  await page.getByRole('button', { name: /Продовжити/ }).click();
  await page.getByRole('button', { name: 'середа, 4 листопада' }).click();
  await page.getByRole('button', { name: '10:00', exact: true }).click();
}
async function fillContact(page: Page) {
  await page.getByRole('button', { name: /Продовжити/ }).click();
  await page.getByLabel('Ваше вигадане ім’я').fill('Тестовий Гість');
  await page.getByRole('textbox', { name: 'Тестовий email', exact: true }).fill('guest@example.com');
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Перейти до оплати' }).click();
}
async function confirmBooking(page: Page) {
  if (await page.getByRole('button', { name: 'Перейти до оплати' }).isVisible()) await page.getByRole('button', { name: 'Перейти до оплати' }).click();
  await page.getByRole('button', { name: /Підтвердити демо-запис/ }).click();
  await expect(page.getByText('Демо — нікуди не надіслано')).toBeVisible();
  return (await page.locator('.booking-number').innerText()).trim();
}
test('booking, reload, lookup, cancellation and rebooking', async ({ page }) => {
  await start(page); await chooseTime(page); await fillContact(page); const id = await confirmBooking(page);
  await page.reload(); await page.getByRole('link', { name: /Мої записи/ }).first().click();
  await page.getByLabel('Номер тестової броні').fill(id); await page.getByRole('button', { name: /Знайти запис/ }).click();
  await expect(page.getByText('Стрижка + борода', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Скасувати тестовий запис' }).click();
  await page.getByRole('button', { name: 'Так, скасувати' }).click();
  await expect(page.getByText('Скасовано', { exact: true })).toBeVisible();
  await page.goto('/'); await chooseTime(page); await fillContact(page); const secondId = await confirmBooking(page); expect(secondId).not.toBe(id);
});
test('invalid contacts, consent, past dates, breaks and closing', async ({ page }) => {
  await start(page); await chooseTime(page);
  await expect(page.getByRole('button', { name: 'понеділок, 2 листопада' })).toBeDisabled();
  await expect(page.getByRole('button', { name: '18:30', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: '14:00', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: '18:00', exact: true })).toBeVisible();
  await page.getByRole('button', { name: /Продовжити/ }).click();
  await page.getByRole('button', { name: /Перейти до оплати/ }).click();
  await expect(page.getByText('Підтвердьте використання вигаданих даних.')).toBeVisible();
  await page.getByLabel('Ваше вигадане ім’я').fill('Тестовий Гість');
  await page.getByRole('textbox', { name: 'Тестовий email', exact: true }).fill('real@gmail.com'); await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: /Перейти до оплати/ }).click();
  await expect(page.getByText(/Для демо використайте адресу/)).toBeVisible();
  await page.getByLabel('Спосіб зв’язку').selectOption('phone');
  await page.getByRole('textbox', { name: 'Тестовий телефон', exact: true }).fill('+380671234567');
  await page.getByRole('button', { name: /Перейти до оплати/ }).click();
  await expect(page.getByText(/Тестовий формат:/)).toBeVisible();
  await page.getByRole('textbox', { name: 'Тестовий телефон', exact: true }).fill('+380000123456'); await confirmBooking(page);
});
test('two tabs submitting the same slot keep exactly one active booking', async ({ page, context }) => {
  await start(page); await chooseTime(page); await fillContact(page);
  const other = await context.newPage(); await start(other); await chooseTime(other); await fillContact(other);
  await Promise.all([page.getByRole('button', { name: /Підтвердити демо-запис/ }).click(), other.getByRole('button', { name: /Підтвердити демо-запис/ }).click()]);
  await expect.poll(async () => page.evaluate(() => JSON.parse(localStorage.getItem('booknest.demo.v1')!).bookings.length)).toBe(1);
  const confirmed = await page.getByText('Демо — нікуди не надіслано').count() + await other.getByText('Демо — нікуди не надіслано').count(); expect(confirmed).toBe(1);
});
test('admin edits schedule, breaks and service; day/week calendar and cancellation', async ({ page }) => {
  await start(page); await chooseTime(page); await fillContact(page); await confirmBooking(page);
  await page.goto('/admin-demo'); await expect(page.getByText('Демо без контролю доступу', { exact: true })).toBeVisible();
  await page.getByLabel('Дата календаря адміністратора').fill('2026-11-04');
  await page.getByRole('button', { name: 'Тиждень', exact: true }).click(); await expect(page.locator('.admin-day')).toHaveCount(7);
  await page.getByRole('button', { name: 'День', exact: true }).click();
  await page.getByRole('button', { name: 'Скасувати тестовий запис' }).click(); await page.getByRole('button', { name: 'Так, скасувати' }).click(); await expect(page.getByText('Скасовано', { exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Графік майстрів' }).click(); const editor = page.locator('.editor').first();
  await editor.getByLabel('Початок дня').fill('11:00'); await editor.getByLabel('Кінець дня').fill('18:00');
  await editor.getByLabel('Початок перерви 1', { exact: true }).fill('13:00');
  await editor.getByLabel('Кінець перерви 1', { exact: true }).fill('14:00');
  await editor.getByLabel('Ср', { exact: true }).check(); await editor.getByRole('button', { name: 'Зберегти графік' }).click();
  await expect.poll(async () => page.evaluate(() => JSON.parse(localStorage.getItem('booknest.demo.v1')!).masters[0].start)).toBe(660);
  await expect(editor.getByText('Графік збережено.')).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('booknest.demo.v1')!).masters[0].breaks)).toEqual([{ start: 780, end: 840 }]);
  await page.reload(); await page.getByRole('tab', { name: 'Графік майстрів' }).click(); await expect(page.locator('.editor').first().getByLabel('Ср', { exact: true })).toBeChecked();
  await page.getByRole('tab', { name: 'Послуги', exact: true }).click(); const service = page.locator('.editor').first();
  await service.getByLabel('Тривалість, хв').fill('90'); await service.getByLabel('Демо-ціна, ₴').fill('650'); await service.getByRole('button', { name: 'Зберегти послугу' }).click();
  await page.goto('/'); await expect(page.getByRole('button', { name: /Чоловіча стрижка/ })).toContainText('90 хв'); await expect(page.getByRole('button', { name: /Чоловіча стрижка/ })).toContainText('650');
  await page.getByRole('button', { name: /Чоловіча стрижка/ }).click(); await page.getByRole('button', { name: /Продовжити/ }).click(); await page.getByRole('button', { name: /Марко/ }).click(); await page.getByRole('button', { name: /Продовжити/ }).click(); await page.getByRole('button', { name: 'середа, 4 листопада' }).click(); await expect(page.getByText('Цей день для відпочинку')).toBeVisible();
});
test('corrupt storage recovery and blocked writes show honest errors', async ({ page }) => {
  await start(page); await page.evaluate(() => localStorage.setItem('booknest.demo.v1', '{bad json')); await page.reload();
  await expect(page.getByText(/Локальні дані пошкоджені/)).toBeVisible();
  page.once('dialog', dialog => dialog.accept()); await page.getByRole('button', { name: 'Очистити дані BookNest' }).click(); await expect(page.getByRole('heading', { name: 'Що зробимо сьогодні?' })).toBeVisible();
  await chooseTime(page); await fillContact(page);
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('quota', 'QuotaExceededError'); }; });
  await page.getByRole('button', { name: /Підтвердити демо-запис/ }).click(); await expect(page.getByText(/Не вдалося зберегти дані/)).toBeVisible(); await expect(page.getByText('Демо — нікуди не надіслано')).toHaveCount(0);
});
test('responsive layouts 360 / 768 / 1440, keyboard, screenshots and no external requests', async ({ page }) => {
  const remote: string[] = [], errors: string[] = [];
  page.on('request', r => { if (!r.url().startsWith('http://127.0.0.1') && !r.url().startsWith('data:')) remote.push(r.url()); });
  page.on('pageerror', e => errors.push(e.message));
  await start(page);
  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await expect(page.getByRole('button', { name: /Повний ритуал/ })).toBeVisible();
  }
  await page.keyboard.press('Tab'); await expect(page.getByRole('link', { name: 'Перейти до вмісту' })).toBeFocused();
  await page.getByRole('button', { name: /Стрижка \+ борода/ }).click();
  await page.evaluate(() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); });
  await page.mouse.move(0, 0);
  await page.screenshot({ path: 'docs/screenshots/01-services-desktop.png', fullPage: true });
  await chooseTime(page); await page.screenshot({ path: 'docs/screenshots/02-time-desktop.png', fullPage: true });
  await page.setViewportSize({ width: 360, height: 800 }); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: 'docs/screenshots/03-mobile.png', fullPage: true });
  await fillContact(page); await confirmBooking(page); await page.goto('/admin-demo'); await page.setViewportSize({ width: 1440, height: 1000 }); await page.getByLabel('Дата календаря адміністратора').fill('2026-11-04'); await page.screenshot({ path: 'docs/screenshots/04-admin-desktop.png', fullPage: true });
  for (const width of [360, 768, 1440]) { await page.setViewportSize({ width, height: 1000 }); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); }
  expect(remote).toEqual([]); expect(errors).toEqual([]);
});
