import { test, expect } from '@playwright/test';

test('mobile strength: immutable offline revisions, restart, two workouts, official replay', async ({ page, context, request }, testInfo) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 390, height: 844 });
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
  const email = `strength-${Date.now()}@test.com`; const password = 'StrengthTest123!';
  const registered = await request.post('http://127.0.0.1:18082/api/v1/auth/register', { data: { email, password, displayName: 'Strength tester' } });
  expect(registered.ok()).toBeTruthy();
  const account = await registered.json();
  const headers = { Authorization: `Bearer ${account.token}` };
  await page.goto('/train'); await page.getByLabel('Email', { exact: true }).fill(email); await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await page.getByLabel('Offline PIN', { exact: true }).fill('123456'); await page.getByLabel('Confirm PIN').fill('123456');
  await page.getByRole('button', { name: 'Enable offline unlock' }).click();
  await expect(page.getByRole('link', { name: /Sync Center: Synced/ })).toBeVisible();
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await context.setOffline(true); await page.reload();
  await page.getByLabel('Offline PIN', { exact: true }).fill('123456'); await page.getByRole('button', { name: 'Unlock offline', exact: true }).click();
  await page.getByRole('button', { name: 'New strength routine', exact: true }).click();
  const form = page.getByRole('dialog', { name: 'New strength routine', exact: true });
  await form.getByLabel('Routine name').fill('Offline bench');
  await form.getByRole('button', { name: 'Choose exercise', exact: true }).click();
  await page.getByRole('dialog', { name: 'Choose exercise', exact: true }).getByRole('button', { name: 'Custom exercise', exact: true }).click();
  const custom = page.getByRole('dialog', { name: 'Custom exercise', exact: true });
  await custom.getByLabel('Exercise name').fill('Custom bench'); await custom.getByLabel('Equipment', { exact: true }).fill('barbell');
  await custom.getByLabel('External load / assistance').check();
  await custom.getByRole('button', { name: 'Save exercise' }).click();
  await expect(custom).not.toBeVisible();
  await form.getByLabel('Working sets').fill('2'); await form.getByLabel('Warm-up sets').fill('1'); await form.getByLabel('Rest seconds', { exact: true }).fill('0');
  await expect(form.getByLabel('Working sets')).toHaveValue('2');
  await form.getByRole('button', { name: 'Save routine' }).click();
  const routine = () => page.locator('article').filter({ has: page.getByRole('heading', { name: 'Offline bench', exact: true }) });
  await routine().getByRole('button', { name: 'Start workout', exact: true }).click();
  await expect(page).toHaveURL(/train\/session/);
  await expect(page.getByRole('navigation', { name: 'Primary navigation' })).toHaveCount(0);
  await expect(page.getByLabel('Weight kg', { exact: true })).toHaveValue('10');
  await page.getByRole('button', { name: 'Complete set', exact: true }).click();
  await expect(page.getByText('1 / 3 sets', { exact: true })).toBeVisible();
  await page.getByLabel('Reps', { exact: true }).fill('8'); await page.getByRole('button', { name: 'Complete set', exact: true }).click();
  await expect(page.getByText('2 / 3 sets', { exact: true })).toBeVisible();
  await page.reload(); await page.getByLabel('Offline PIN', { exact: true }).fill('123456'); await page.getByRole('button', { name: 'Unlock offline', exact: true }).click();
  await page.getByLabel('Reps', { exact: true }).fill('8'); await page.getByRole('button', { name: 'Complete set', exact: true }).click();
  await expect(page.getByText('3 / 3 sets', { exact: true })).toBeVisible();
  await expect(page.getByRole('timer')).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath('strength-focus-mobile.png'), fullPage: true });
  await page.getByRole('button', { name: 'Finish workout', exact: true }).click();
  await page.getByRole('dialog', { name: 'Finish workout', exact: true }).getByRole('button', { name: 'Save workout' }).click();
  await expect(page.getByText('Pending official sync', { exact: true }).first()).toBeVisible();
  const firstSummary = page.url();
  await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('link', { name: 'Train', exact: true }).click(); await routine().getByRole('button', { name: 'Edit Offline bench', exact: true }).click();
  const edit = page.getByRole('dialog', { name: 'Edit routine', exact: true });
  await edit.getByLabel('Load kg', { exact: true }).fill('30'); await edit.getByRole('button', { name: 'Save routine' }).click();
  await routine().getByRole('button', { name: 'Start workout', exact: true }).click();
  for (let i = 0; i < 3; i++) {
    await page.getByLabel('Reps', { exact: true }).fill(i === 0 ? '6' : '7');
    await page.getByRole('button', { name: 'Complete set', exact: true }).click();
    await expect(page.getByText(`${i + 1} / 3 sets`, { exact: true })).toBeVisible();
  }
  await page.getByRole('button', { name: 'Finish workout', exact: true }).click();
  await page.getByRole('dialog', { name: 'Finish workout', exact: true }).getByRole('button', { name: 'Save workout' }).click();
  await context.setOffline(false);
  await expect(page.getByRole('link', { name: /Sync Center: Synced/ })).toBeVisible({ timeout: 30000 });
  await expect(page.getByText('Pending official sync', { exact: true })).toHaveCount(0);
  const history = await (await request.get('http://127.0.0.1:18082/api/v1/sessions', { headers })).json();
  expect(history.content).toHaveLength(2);
  const workouts = await Promise.all(history.content.map(async (h: { sessionId: string }) => (await request.get(`http://127.0.0.1:18082/api/v1/sessions/${h.sessionId}`, { headers })).json()));
  expect(workouts.map(s => s.plannedSets[1].prescription.loadKg).sort((a, b) => a - b)).toEqual([20, 30]);
  expect(workouts[0].routineRevisionId).not.toBe(workouts[1].routineRevisionId);
  await page.goto('/train');
  await expect(routine()).toBeVisible();
  await context.setOffline(true);
  await routine().getByRole('button', { name: 'Start workout', exact: true }).click();
  await page.getByRole('button', { name: 'Complete set', exact: true }).click();
  await expect(page.getByText('1 / 3 sets', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Quit workout', exact: true }).click();
  await page.getByRole('button', { name: 'Leave and resume later' }).click();
  await page.getByRole('link', { name: 'Resume workout' }).click();
  await expect(page.getByText('1 / 3 sets', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Quit workout', exact: true }).click();
  await page.getByRole('button', { name: 'Cancel workout', exact: true }).click();
  await expect(page).toHaveURL(/\/today$/);
  await expect(page.getByRole('link', { name: 'Resume workout' })).toHaveCount(0);
  await context.setOffline(false);
  await expect(page.getByRole('link', { name: /Sync Center: Synced/ })).toBeVisible({ timeout: 30000 });
  expect((await request.get('http://127.0.0.1:18082/api/v1/sessions/active', { headers })).status()).toBe(404);
  expect((await (await request.get('http://127.0.0.1:18082/api/v1/sessions', { headers })).json()).content).toHaveLength(2);
  await page.goto(firstSummary); await expect(page.getByText(/22\.5/).first()).toBeVisible();
  for (const viewport of [{ width: 320, height: 740 }, { width: 360, height: 740 }, { width: 430, height: 844 }, { width: 1280, height: 900 }]) {
    await page.setViewportSize(viewport);
    for (const route of ['/today', '/train', '/exercises', '/progress', '/coach', '/profile']) {
      await page.goto(route);
      if (route === '/profile') {
        const setup = page.getByRole('dialog', { name: 'Set up training', exact: true }); await expect(setup).toBeVisible();
        await setup.getByRole('button', { name: 'Close', exact: true }).click();
      }
      await expect(page.locator('main')).toBeVisible();
      await page.evaluate(() => { document.documentElement.style.fontSize = '20px'; });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${route} at ${viewport.width}px`).toBeTruthy();
      if (viewport.width === 360 || viewport.width === 1280) await page.screenshot({ path: testInfo.outputPath(`${route.slice(1)}-${viewport.width}.png`), fullPage: true, animations: 'disabled' });
    }
    await page.getByRole('tab', { name: 'Settings', exact: true }).click(); await page.getByLabel('Appearance').selectOption('dark');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.screenshot({ path: testInfo.outputPath(`profile-dark-${viewport.width}.png`), fullPage: true, animations: 'disabled' });
  }
  expect(errors).toEqual([]);
});
