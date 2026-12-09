// syncReminders against a fake OS notification API (T12): a scheduling failure
// must surface to the caller, which keeps saved data and shows a notice.
import { beforeEach, describe, expect, it, vi } from 'vitest';

const os = vi.hoisted(() => ({
  granted: true,
  canAskAgain: true,
  scheduled: [] as { identifier: string; content: { title: string; data: Record<string, unknown> } }[],
  failSchedule: false,
}));

vi.mock('expo-notifications', () => ({
  SchedulableTriggerInputTypes: { DATE: 'date', TIME_INTERVAL: 'timeInterval' },
  setNotificationHandler: vi.fn(),
  getPermissionsAsync: vi.fn(async () => ({ granted: os.granted, canAskAgain: os.canAskAgain })),
  getAllScheduledNotificationsAsync: vi.fn(async () => os.scheduled),
  cancelScheduledNotificationAsync: vi.fn(async (id: string) => {
    os.scheduled = os.scheduled.filter((r) => r.identifier !== id);
  }),
  scheduleNotificationAsync: vi.fn(async (req: { identifier: string; content: { title: string; data: Record<string, unknown> } }) => {
    if (os.failSchedule) throw new Error('UNUserNotificationCenter: could not schedule');
    os.scheduled.push({ identifier: req.identifier, content: req.content });
    return req.identifier;
  }),
}));
vi.mock('expo-secure-store', () => ({ getItemAsync: vi.fn(async () => null), setItemAsync: vi.fn() }));

const Notifications = await import('expo-notifications');
const { syncReminders } = await import('../src/lib/reminders');

const inTwoDays = () => new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();
const open = [{ id: 'a1', courseName: '운영체제', title: '보고서', dueAt: inTwoDays(), submittedAt: null }];

beforeEach(() => {
  os.granted = true;
  os.canAskAgain = true;
  os.scheduled = [];
  os.failSchedule = false;
  vi.mocked(Notifications.scheduleNotificationAsync).mockClear();
});

describe('syncReminders', () => {
  it('schedules once and leaves an unchanged reminder alone on the next sync', async () => {
    expect(await syncReminders(open)).toMatchObject({ state: 'scheduled', count: 1 });
    await syncReminders(open);
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
    expect(os.scheduled.map((r) => r.identifier)).toEqual(['due-a1']);
  });

  it('rejects when the OS refuses to schedule, without touching the assignment (T12)', async () => {
    os.failSchedule = true;
    const before = structuredClone(open);
    await expect(syncReminders(open)).rejects.toThrow('could not schedule');
    expect(open).toEqual(before); // the caller's data is never modified
    expect(os.scheduled).toEqual([]);

    os.failSchedule = false; // the next list load retries and succeeds
    expect(await syncReminders(open)).toMatchObject({ state: 'scheduled', count: 1 });
  });

  it('schedules nothing and clears old reminders when permission is denied (T09)', async () => {
    await syncReminders(open);
    os.granted = false;
    os.canAskAgain = false;
    expect(await syncReminders(open)).toEqual({ state: 'denied', count: 0, next: null });
    expect(os.scheduled).toEqual([]);
  });
});
