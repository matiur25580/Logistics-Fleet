const r = require('express').Router();
const AuditLog = require('../models/AuditLog');
const { authorize } = require('../middleware/auth');

// Audit history is intentionally read-only through the API. Retention or
// archival must be handled by a separately governed process, never by an
// interactive endpoint that can erase the evidence being reviewed.
r.get('/', authorize('Admin'), async (req, res) => {
  res.json(await AuditLog.find({}).sort({ createdAt: -1 }).limit(200));
});

module.exports = r;
