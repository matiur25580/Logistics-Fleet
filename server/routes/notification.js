const r = require('express').Router();
const Notification = require('../models/Notification');
const User = require('../models/User');
const { authorize } = require('../middleware/auth');
const { buildNotificationPayload } = require('../utils/notificationPolicy');

r.get('/my', async (req, res) => {
  res.json(await Notification.find({ to: req.user.email }).sort({ createdAt: -1 }).limit(60));
});
r.put('/read-all', async (req, res) => {
  await Notification.updateMany({ to: req.user.email }, { read: true });
  res.json({ msg: 'ok' });
});
r.put('/:id/read', async (req, res) => {
  const result = await Notification.updateOne({ _id: req.params.id, to: req.user.email }, { $set: { read: true } });
  if (!result.matchedCount) return res.status(404).json({ msg: 'Notification not found' });
  return res.json({ msg: 'ok' });
});
r.post('/', authorize('Admin', 'FleetManager'), async (req, res) => {
  const result = buildNotificationPayload(req.body || {});
  if (result.error) return res.status(400).json({ message: result.error });
  const recipient = await User.findOne({ email: result.value.to }).select('_id email');
  if (!recipient) return res.status(404).json({ message: 'Recipient account not found.' });
  const notification = await Notification.create(result.value);
  return res.status(201).json(notification);
});

module.exports = r;
