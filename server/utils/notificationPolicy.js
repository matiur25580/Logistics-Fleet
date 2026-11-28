const ALLOWED_TYPES = new Set(['info', 'alert', 'success', 'warning']);

function buildNotificationPayload(body = {}) {
  const to = typeof body.to === 'string' ? body.to.trim().toLowerCase() : '';
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const message = typeof body.message === 'string' ? body.message.trim() : '';
  const type = typeof body.type === 'string' ? body.type : 'info';

  if (!to || to.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    return { error: 'A valid recipient email is required.' };
  }
  if (!title || title.length > 120 || !message || message.length > 1000) {
    return { error: 'A title (max 120 characters) and message (max 1000 characters) are required.' };
  }
  if (!ALLOWED_TYPES.has(type)) return { error: 'Invalid notification type.' };

  return { value: { to, title, message, type, read: false } };
}

module.exports = { buildNotificationPayload, ALLOWED_TYPES };
