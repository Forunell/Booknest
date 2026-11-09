import { test, expect, type Page } from '@playwright/test';
async function paymentPage(page: Page) {
  await page.clock.install({ time: new Date('2026-11-07T06:00:00Z') });
  await page.goto('/');
  await page.getByRole('button', { name: /Чоловіча стрижка/ }).click();
  await page.getByRole('button', { name: /Продовжити/ }).click();
  await page.getByRole('button', { name: /Марко/ }).click();
  await page.getByRole('button', { name: /Продовжити/ }).click();
  await page.getByRole('button', { name: 'вівторок, 10 листопада' }).click();
  await page.getByRole('button', { name: '10:00', exact: true }).click();
  await page.getByRole('button', { name: /Продовжити/ }).click();
  await page.getByLabel('Ваше вигадане ім’я').fill('Тестовий Гість');
  await page.getByRole('textbox', { name: 'Тестовий email', exact: true }).fill('guest@example.com');
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Перейти до оплати' }).click();
}
async function stored(page: Page) { return page.evaluate(() => JSON.parse(localStorage.getItem('booknest.demo.v1') ?? '{"bookings":[]}').bookings); }

test('deposit: waiting, decline, cancellation, retry, success and persistence', async ({ page }) => {
  await paymentPage(page);
  await expect(page.getByText('Демонстраційний режим. Реальні кошти не списуються', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: /Передоплата 20%/ }).click();
  await expect(page.locator('.payment-due')).toContainText('110 ₴');
  await page.getByLabel('Результат тестової операції').selectOption('declined');
  await page.getByRole('button', { name: /Симулювати оплату/ }).click();
  await expect(page.getByText('Очікування · виконуємо симуляцію…')).toBeVisible();
  await expect(page.getByText(/Операцію відхилено/)).toBeVisible();
  expect(await stored(page)).toHaveLength(0);
  await page.getByLabel('Результат тестової операції').selectOption('success');
  await page.getByRole('button', { name: /Симулювати оплату/ }).click();
  await page.getByRole('button', { name: 'Скасувати операцію' }).click();
  await page.clock.runFor(2000);
  await expect(page.getByText(/Операцію скасовано/)).toBeVisible();
  expect(await stored(page)).toHaveLength(0);
  await page.getByRole('button', { name: /Симулювати оплату/ }).click();
  await expect(page.getByText('Демо — нікуди не надіслано')).toBeVisible();
  expect((await stored(page))[0].payment).toEqual({ plan: 'deposit', amount: 110, status: 'paid' });
  await page.goto('/my-bookings'); await page.reload();
  await expect(page.getByText(/Сплачено 110 ₴ — симуляція · Залишок 440 ₴/)).toBeVisible();
});

test('full payment, reschedule to another master and date, simulated refund', async ({ page }) => {
  await paymentPage(page);
  await page.getByRole('button', { name: /Повна оплата/ }).click();
  await page.getByRole('button', { name: 'Симулювати оплату 550 ₴' }).click();
  await expect(page.getByText('Демо — нікуди не надіслано')).toBeVisible();
  const initial = (await stored(page))[0];
  await page.goto('/my-bookings');
  await page.getByRole('button', { name: 'Перенести запис' }).click();
  await expect(page.getByRole('button', { name: 'Зберегти перенесення' })).toBeDisabled();
  await page.getByLabel('Новий майстер').selectOption('alex');
  await page.getByLabel('Нова дата').fill('2026-11-11');
  await page.getByRole('button', { name: '11:00', exact: true }).click();
  await page.getByRole('button', { name: 'Зберегти перенесення' }).click();
  await expect(page.getByText(/Запис перенесено/)).toBeVisible();
  await page.reload();
  const moved = (await stored(page))[0];
  expect(moved.id).toBe(initial.id); expect(moved.masterId).toBe('alex'); expect(moved.date).toBe('2026-11-11'); expect(moved.start).toBe(660); expect(moved.payment).toEqual(initial.payment);
  await page.getByRole('button', { name: 'Скасувати тестовий запис' }).click();
  await page.getByRole('button', { name: 'Залишити запис' }).click();
  expect((await stored(page))[0].status).toBe('active');
  await page.getByRole('button', { name: 'Скасувати тестовий запис' }).click();
  await page.getByRole('button', { name: 'Так, скасувати' }).click();
  await expect(page.getByText(/Повернення 550 ₴ — симуляція/)).toBeVisible();
});

test('changing service, master and date clears selected time and updates total', async ({ page }) => {
  await paymentPage(page);
  await page.getByRole('button', { name: '01 Послуга' }).or(page.getByRole('button', { name: '✓ Послуга', exact: true })).click();
  await page.getByRole('button', { name: /Повний ритуал/ }).click();
  await expect(page.locator('.summary-total')).toContainText('1100');
  await page.getByRole('button', { name: /Продовжити/ }).click();
  await page.getByRole('button', { name: /Денис/ }).click();
  await page.getByRole('button', { name: /Продовжити/ }).click();
  await expect(page.getByRole('button', { name: /Продовжити/ })).toBeDisabled();
  await page.getByRole('button', { name: '11:00', exact: true }).click();
  await page.getByRole('button', { name: 'середа, 11 листопада' }).click();
  await expect(page.getByRole('button', { name: /Продовжити/ })).toBeDisabled();
});

test('leaving a pending payment cancels its delayed callback', async ({ page }) => {
  await paymentPage(page); await page.getByRole('button', { name: /Повна оплата/ }).click();
  await page.getByRole('button', { name: /Симулювати оплату/ }).click();
  await page.getByRole('button', { name: '← Назад' }).click();
  await page.clock.runFor(2500);
  expect(await stored(page)).toHaveLength(0);
  await expect(page.getByRole('heading', { name: 'Залишилося познайомитися' })).toBeVisible();
});

test('two paid submissions create exactly one charge simulation and one reservation', async ({ page, context }) => {
  await paymentPage(page); const other = await context.newPage(); await paymentPage(other);
  await page.getByRole('button', { name: /Повна оплата/ }).click();
  await other.getByRole('button', { name: /Повна оплата/ }).click();
  await Promise.all([page.getByRole('button', { name: /Симулювати оплату/ }).click(), other.getByRole('button', { name: /Симулювати оплату/ }).click()]);
  await expect.poll(async () => (await stored(page)).length).toBe(1);
  await expect.poll(async () => await page.getByText(/Цей час уже недоступний/).count() + await other.getByText(/Цей час уже недоступний/).count()).toBe(1);
  expect((await stored(page))[0].payment.amount).toBe(550);
});

test('portfolio screenshots, images and responsive payment / management', async ({ page }) => {
  await paymentPage(page); await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByRole('button', { name: /Передоплата 20%/ }).click();
  await page.screenshot({ path: 'docs/screenshots/05-payment-desktop.png', fullPage: true });
  for (const width of [360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.getByRole('button', { name: /Симулювати оплату/ }).click();
  await expect(page.getByText('Демо — нікуди не надіслано')).toBeVisible();
  await page.screenshot({ path: 'docs/screenshots/06-confirmation-desktop.png', fullPage: true });
  await page.goto('/my-bookings'); await page.getByRole('button', { name: 'Перенести запис' }).click();
  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.getByLabel('Нова дата').fill('2026-11-11');
  await page.getByRole('button', { name: '11:00', exact: true }).click();
  await page.screenshot({ path: 'docs/screenshots/07-reschedule-desktop.png', fullPage: true });
  await page.goto('/'); await page.getByRole('button', { name: /Продовжити/ }).click();
  await expect(page.getByRole('img', { name: /Марко/ })).toBeVisible();
  for (const path of ['/images/studio.webp', '/images/masters.webp']) expect((await page.request.get(path)).ok()).toBe(true);
  await page.screenshot({ path: 'docs/screenshots/08-masters-desktop.png', fullPage: true });
  await page.goto('/'); await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: 'docs/screenshots/09-services-mobile.png', fullPage: true });
});
