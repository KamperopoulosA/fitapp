import { describe, expect, it, vi } from 'vitest';
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: {} }));
import { reminderDate } from './reminders';
describe('reminder quiet hours', () => {
  it('moves late evening reminders to the next morning', () => {
    const date = reminderDate('2026-10-18', '23:00', '22:00', '08:00');
    expect(date.getDate()).toBe(19); expect(date.getHours()).toBe(8);
  });
  it('moves early morning reminders to the same morning quiet end', () => {
    const date = reminderDate('2026-10-18', '06:00', '22:00', '08:00');
    expect(date.getDate()).toBe(18); expect(date.getHours()).toBe(8);
  });
  it('keeps a permitted reminder and treats equal quiet boundaries as disabled', () => {
    expect(reminderDate('2026-10-18', '18:00', '22:00', '08:00').getHours()).toBe(18);
    expect(reminderDate('2026-10-18', '06:00', '08:00', '08:00').getHours()).toBe(6);
  });
});
