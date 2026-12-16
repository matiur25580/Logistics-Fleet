const OBJECT_ID = /^[a-f0-9]{24}$/i;

function normalizeServiceUpdate(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const update = {};
  if (Object.prototype.hasOwnProperty.call(input, 'nextServiceDue')) {
    if (typeof input.nextServiceDue !== 'string' && !(input.nextServiceDue instanceof Date)) return null;
    const due = new Date(input.nextServiceDue);
    if (Number.isNaN(due.getTime())) return null;
    update.nextServiceDue = due;
  }
  if (Object.prototype.hasOwnProperty.call(input, 'odometer')) {
    if (typeof input.odometer !== 'number' || !Number.isFinite(input.odometer) || input.odometer < 0) return null;
    update.odometer = input.odometer;
  }
  if (Object.keys(update).length === 0) return null;
  return update;
}

function isVehicleId(value) {
  return typeof value === 'string' && OBJECT_ID.test(value);
}

module.exports = { normalizeServiceUpdate, isVehicleId };
