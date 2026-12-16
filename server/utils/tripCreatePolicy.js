const mongoose = require('mongoose');

const TRIP_CREATE_FIELDS = ['bookingId', 'vehicle', 'driver', 'from', 'to', 'startDate', 'endDate'];

function buildTripCreatePayload(body = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const payload = {};
  for (const field of TRIP_CREATE_FIELDS) {
    if (body[field] !== undefined) payload[field] = body[field];
  }
  if (!mongoose.isValidObjectId(payload.vehicle) || !mongoose.isValidObjectId(payload.driver)) return null;
  if (typeof payload.from !== 'string' || !payload.from.trim() || payload.from.trim().length > 200) return null;
  if (typeof payload.to !== 'string' || !payload.to.trim() || payload.to.trim().length > 200) return null;
  payload.from = payload.from.trim();
  payload.to = payload.to.trim();

  const hasStart = payload.startDate !== undefined;
  const hasEnd = payload.endDate !== undefined;
  if (hasStart !== hasEnd) return null;
  if (hasStart) {
    payload.startDate = new Date(payload.startDate);
    payload.endDate = new Date(payload.endDate);
    if (Number.isNaN(payload.startDate.getTime()) || Number.isNaN(payload.endDate.getTime())) return null;
    if (payload.endDate <= payload.startDate) return null;
  }
  payload.status = 'Scheduled';
  return payload;
}

module.exports = { buildTripCreatePayload };
