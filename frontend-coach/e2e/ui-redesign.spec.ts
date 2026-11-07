import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function audit(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(violations.map(({ id, nodes }) => ({ id, targets: nodes.map(node => node.target) }))).toEqual([]);
}

test('mobile shell, keyboard tabs, editor focus and responsive themes', async ({ page, request }, testInfo) => {
  const pageErrors: string[] = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.setViewportSize({ width: 390, height: 844 });
  const email = `ui-${Date.now()}@example.com`;
  const password = 'UiReviewTest123!';
  expect((await request.post('http://127.0.0.1:18082/api/v1/auth/register', {
    data: { email, password, displayName: 'UI tester' },
  })).ok()).toBeTruthy();
  await page.goto('/today');
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await page.getByLabel('Offline PIN', { exact: true }).fill('123456');
  await page.getByLabel('Confirm PIN').fill('123456');
  await page.getByRole('button', { name: 'Enable offline unlock' }).click();
  await expect(page.getByRole('heading', { name: 'Your next workout' })).toBeVisible();
  await audit(page);

  await page.getByRole('link', { name: /Sync Center:/ }).filter({ visible: true }).click();
  const sync = page.getByRole('tab', { name: 'Offline & Sync', exact: true });
  const settings = page.getByRole('tab', { name: 'Settings', exact: true });
  await expect(sync).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: 'Download offline data' }).click();
  const recovery = page.getByRole('dialog', { name: 'Offline data on this device' });
  await expect(recovery.getByText('Changes waiting to sync')).toBeVisible();
  await audit(page);
  await page.screenshot({ path: testInfo.outputPath('offline-data-390.png') });
  for (const [button, extension] of [['Download summary (.txt)', '.txt'], ['Download recovery file (.json)', '.json']]) {
    const download = page.waitForEvent('download');
    await recovery.getByRole('button', { name: button, exact: true }).click();
    expect((await download).suggestedFilename().endsWith(extension)).toBe(true);
  }
  await recovery.getByRole('button', { name: 'Close', exact: true }).click();
  await sync.focus();
  await page.keyboard.press('Home');
  await expect(page.getByRole('tab', { name: 'Training', exact: true })).toBeFocused();
  await expect(sync).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('End');
  await expect(settings).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Training', exact: true })).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Space');
  await expect(settings).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tabpanel', { name: 'Settings' })).toBeVisible();
  const timezone = page.getByLabel('Timezone');
  await timezone.fill('Invalid/Zone');
  await expect(timezone).toHaveAttribute('aria-invalid', 'true');
  await page.getByRole('button', { name: 'Save preferences' }).click();
  await expect(timezone).toHaveValue('Invalid/Zone');
  await expect(page.getByText('Enter a valid time zone in Settings before saving.')).toBeVisible();
  await timezone.fill('Europe/Athens');

  for (const theme of ['light', 'dark']) {
    await page.goto('/profile?tab=settings');
    await page.getByLabel('Appearance').selectOption(theme);
    await page.getByRole('link', { name: 'Train', exact: true }).filter({ visible: true }).click();
    const trigger = page.getByRole('button', { name: 'New strength routine', exact: true });
    await trigger.click();
    const editor = page.getByRole('dialog');
    await expect(editor).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(editor).toHaveCount(0);
    await expect(trigger).toBeFocused();
    await audit(page);

    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: width === 320 ? 480 : 844 });
      await page.evaluate(large => { document.documentElement.style.fontSize = large ? '20px' : ''; }, width === 320);
      await expect(page.locator(width < 1024 ? '.bottom-tabbar' : '.desktop-nav')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${theme} at ${width}px`).toBe(true);
      await page.screenshot({ path: testInfo.outputPath(`train-${theme}-${width}.png`) });
    }
  }
  expect(pageErrors).toEqual([]);
});
