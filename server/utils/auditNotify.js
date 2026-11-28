const AuditLog = require('../models/AuditLog');
const Notification = require('../models/Notification');
const User = require('../models/User');
const { getAuthenticatedAuditActor } = require('./auditActorPolicy');
const SKIP = ['/api/auth/login','/api/auth/register','/api/auth/send-otp','/api/auth/verify','/api/auth/forgot','/api/auth/reset','/api/notifications','/api/audit'];

async function notifyRoles(roles, title, message, excludeEmail) {
  try {
    const users = await User.find({ role: { $in: roles } }).select('email');
    const docs = users.filter((user) => user.email && user.email !== excludeEmail)
      .map((user) => ({ to: user.email, title, message, type: 'alert' }));
    if (docs.length) await Notification.insertMany(docs);
  } catch (error) {
    // Notification delivery must not break the primary business operation.
  }
}

module.exports = function auditNotify(req, res, next) {
  if (!['POST', 'PUT', 'DELETE', 'PATCH'].includes(req.method)) return next();
  const fullPath = (req.baseUrl || '') + (req.path || '');
  if (SKIP.some((path) => fullPath.startsWith(path))) return next();
  const originalJson = res.json.bind(res);
  res.json = function auditedJson(body) {
    if (res.statusCode < 400) {
      // Authentication middleware has populated req.user from the database before the route responds.
      const { actor, role } = getAuthenticatedAuditActor(req.user);
      const safe = Object.assign({}, req.body || {});
      delete safe.password;
      delete safe.newPassword;
      delete safe.otp;
      AuditLog.create({
        actor, role, action: req.method + ' ' + fullPath,
        entity: (req.baseUrl || '').split('/').pop(),
        details: JSON.stringify(safe).slice(0, 600), ip: req.ip,
      }).catch(() => {});
      const path = fullPath;
      const method = req.method;
      const bodyData = req.body || {};
      if (method === 'POST' && path.startsWith('/api/booking') && !path.includes('billing')) {
        notifyRoles(['Admin', 'FleetManager'], 'New booking received', 'New booking created by ' + actor, actor);
      } else if (path.includes('/billing')) {
        notifyRoles(['Admin'], 'Invoice updated', 'Billing updated by ' + actor, actor);
      } else if (method === 'POST' && path.startsWith('/api/trip')) {
        notifyRoles(['Admin', 'FleetManager'], 'New trip created', 'Trip created by ' + actor, actor);
      } else if (method === 'PUT' && path.startsWith('/api/trip') && /deliver/i.test(bodyData.status || '')) {
        notifyRoles(['Admin'], 'Trip delivered', 'A trip was marked delivered', actor);
      } else if (path.startsWith('/api/fleet')) {
        notifyRoles(['Admin', 'FleetManager'], 'Fleet updated', method + ' ' + path + ' by ' + actor, actor);
      } else if (path.startsWith('/api/maintenance')) {
        notifyRoles(['Admin', 'FleetManager'], 'Maintenance update', 'Maintenance activity by ' + actor, actor);
      }
    }
    return originalJson(body);
  };
  return next();
};
