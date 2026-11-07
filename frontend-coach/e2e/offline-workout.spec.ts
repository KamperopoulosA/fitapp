import { expect, test, type Page } from '@playwright/test';

async function unlock(page: Page) {
  await expect(page.getByRole('heading', { name: 'Unlock offline' })).toBeVisible();
  await page.getByLabel('Offline PIN', { exact: true }).fill('123456');
  await page.getByRole('button', { name: 'Unlock offline', exact: true }).click();
}

for (const { width, outage } of [{ width: 390, outage: false }, { width: 1280, outage: false }, { width: 390, outage: true }]) {
  test(`${outage ? 'backend outage' : 'offline'} custom routine, restart, workout and official replay at ${width}px`, async ({ page, context, request }, testInfo) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));
    await page.setViewportSize({ width, height: 844 });
    const email = `offline-${width}-${Date.now()}@example.com`;
    const password = 'OfflineTest123!';
    const register = await request.post('http://127.0.0.1:18082/api/v1/auth/register', { data: { email, password, displayName: 'Offline tester' } });
    expect(register.ok()).toBeTruthy();
    await page.goto('/routines');
    await page.getByLabel('Email', { exact: true }).fill(email);
    await page.getByLabel('Password', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Log in', exact: true }).click();
    await page.getByLabel('Offline PIN', { exact: true }).fill('123456');
    await page.getByLabel('Confirm PIN').fill('123456');
    await page.getByRole('button', { name: 'Enable offline unlock' }).click();
    await expect(page.getByRole('link', { name: /Sync Center: Synced/ }).filter({ visible: true })).toBeVisible();
    await page.evaluate(async () => { await navigator.serviceWorker.ready; });
    // The first page load precedes SW control. Reload online to cache its hashed assets.
    await page.reload();
    await expect(page.getByRole('button', { name: /New timed routine/ })).toBeVisible();
    if (outage) await context.route('**/api/**', (route) => route.abort('connectionrefused'));
    else await context.setOffline(true);
    await page.reload();
    await unlock(page);
    await page.getByRole('button', { name: /New timed routine/ }).click();
    const name = `Offline routine ${width} ${outage ? 'outage' : 'airplane'}`;
    await page.getByLabel('Name', { exact: true }).fill(name);
    const removeButtons = page.getByRole('button', { name: 'Remove', exact: true });
    while (await removeButtons.count() > 1) await removeButtons.last().click();
    await page.getByLabel('Sets', { exact: true }).fill('2');
    await page.getByLabel('Reps', { exact: true }).fill('8');
    await page.getByRole('button', { name: 'Save timed routine', exact: true }).click();
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBeTruthy();
    await page.reload();
    await unlock(page);
    const card = page.locator('article').filter({ has: page.getByRole('heading', { name, exact: true }) });
    await card.getByRole('button', { name: 'Start Session' }).click();
    await expect(page).toHaveURL(/sessionId=local-/);
    const hit = page.getByRole('button', { name: /HIT 8 REPS/i });
    await expect(hit).toBeVisible();
    const hitBounds = await hit.boundingBox();
    expect(hitBounds?.height ?? 0).toBeGreaterThanOrEqual(48);
    if (width === 390) await expect(hit).toBeInViewport({ ratio: 1 });
    await page.screenshot({ path: testInfo.outputPath(`timed-logger-${width}.png`) });
    await page.getByRole('button', { name: /HIT 8 REPS/i }).click();
    // Re-entering the first set after an offline reload must update one logical set.
    await page.reload();
    await unlock(page);
    await page.getByRole('button', { name: /HIT 8 REPS/i }).click();
    await page.getByRole('button', { name: 'Skip Rest', exact: true }).click();
    await page.getByRole('button', { name: /HIT 8 REPS/i }).click();
    await expect(page.getByText('READY TO FINISH', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Skip Rest', exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: 'Finish Session', exact: true }).click();
    await expect(page).toHaveURL(/sessions\/summary/);
    await expect(page.getByText('Pending official sync', { exact: true }).first()).toBeVisible();
    await page.reload();
    await unlock(page);
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath(`pending-${width}.png`), fullPage: true });
    const pendingUrl = page.url();
    await page.getByRole('link', { name: 'View History', exact: true }).click();
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
    await page.goto(pendingUrl);
    await unlock(page);
    if (outage) {
      await context.unroute('**/api/**');
      await page.getByRole('link', { name: /Sync Center:/ }).filter({ visible: true }).click();
      await expect(page).toHaveURL(/profile\?tab=sync$/);
      await expect(page.getByRole('tab', { name: 'Offline & Sync', exact: true })).toHaveAttribute('aria-selected', 'true');
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await page.getByRole('button', { name: 'Retry sync' }).click();
      await page.goto(pendingUrl);
    } else await context.setOffline(false);
    await expect(page.getByRole('link', { name: /Sync Center: Synced/ }).filter({ visible: true })).toBeVisible();
    await expect(page.getByText('Pending official sync', { exact: true })).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
    const token = await page.evaluate(() => localStorage.getItem('density.auth.token'));
    const history = await request.get('http://127.0.0.1:18082/api/v1/sessions', { headers: { Authorization: `Bearer ${token}` } });
    const sessions = (await history.json()).content.filter((item: { templateName: string }) => item.templateName === name);
    expect(sessions).toHaveLength(1);
    const summary = await request.get(`http://127.0.0.1:18082/api/v1/sessions/${sessions[0].sessionId}/summary`, { headers: { Authorization: `Bearer ${token}` } });
    expect((await summary.json()).totals.totalCompletedReps).toBe(16);
    await expect(page.getByText(/nullkg/)).toHaveCount(0);
    expect(pageErrors).toEqual([]);
    await page.screenshot({ path: testInfo.outputPath(`synced-${width}.png`), fullPage: true });
    await page.goto(`/sessions/new?sessionId=${sessions[0].sessionId}`);
    await expect(page).toHaveURL(/sessions\/summary/);
    await page.getByRole('link', { name: 'Today', exact: true }).filter({ visible: true }).click();
    await expect(page.getByRole('heading', { name: 'Your next workout' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Resume workout' })).toHaveCount(0);
  });
}
