const { buildNotificationPayload } = require('../utils/notificationPolicy');

describe('notification payload policy', () => {
  test('accepts a valid recipient and allowlisted fields only', () => {
    expect(buildNotificationPayload({
      to: 'OPS@example.com',
      title: 'Fleet update',
      message: 'Vehicle assigned',
      type: 'alert',
      read: true,
      role: 'Admin',
      actor: 'spoofed@example.com',
    })).toEqual({
      value: {
        to: 'ops@example.com',
        title: 'Fleet update',
        message: 'Vehicle assigned',
        type: 'alert',
        read: false,
      },
    });
  });

  test('rejects malformed recipient addresses and oversized content', () => {
    expect(buildNotificationPayload({ to: 'not-an-email', title: 'Hi', message: 'Hello' }).error).toMatch(/recipient/);
    expect(buildNotificationPayload({ to: 'a@example.com', title: 'x'.repeat(121), message: 'Hello' }).error).toMatch(/title/);
    expect(buildNotificationPayload({ to: 'a@example.com', title: 'Hi', message: 'x'.repeat(1001) }).error).toMatch(/title/);
  });

  test('rejects unsupported notification types', () => {
    expect(buildNotificationPayload({
      to: 'a@example.com', title: 'Hi', message: 'Hello', type: 'system-admin',
    }).error).toMatch(/type/);
  });
});
