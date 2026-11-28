const { buildNotificationPayload } = require('../utils/notificationPolicy');
describe('notification payload policy', () => {
  test('accepts only allowlisted fields and forces unread state', () => {
    expect(buildNotificationPayload({to:'OPS@example.com',title:'Fleet update',message:'Vehicle assigned',type:'alert',read:true,role:'Admin',actor:'spoofed'})).toEqual({
      value:{to:'ops@example.com',title:'Fleet update',message:'Vehicle assigned',type:'alert',read:false}
    });
  });
  test('rejects invalid recipient and oversized content', () => {
    expect(buildNotificationPayload({to:'bad',title:'Hi',message:'Hello'}).error).toMatch(/recipient/);
    expect(buildNotificationPayload({to:'a@example.com',title:'x'.repeat(121),message:'Hello'}).error).toMatch(/title/);
    expect(buildNotificationPayload({to:'a@example.com',title:'Hi',message:'x'.repeat(1001)}).error).toMatch(/title/);
  });
  test('rejects unsupported types', () => {
    expect(buildNotificationPayload({to:'a@example.com',title:'Hi',message:'Hello',type:'system-admin'}).error).toMatch(/type/);
  });
});
