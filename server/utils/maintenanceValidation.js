const OBJECT_ID = /^[a-f0-9]{24}$/i;

function normalizeFuelLogInput(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  if (typeof input.vehicle !== 'string' || !OBJECT_ID.test(input.vehicle)) return null;
  const liters = input.liters;
  const cost = input.cost;
  const odometer = input.odometer;
  if (![liters, cost, odometer].every(value => typeof value === 'number' && Number.isFinite(value))) return null;
  if (liters <= 0 || cost < 0 || odometer < 0) return null;
  const date = input.date === undefined ? new Date() : new Date(input.date);
  if (Number.isNaN(date.getTime())) return null;
  const note = input.note === undefined ? '' : input.note;
  if (typeof note !== 'string' || note.length > 500) return null;
  return { vehicle: input.vehicle, date, liters, cost, odometer, note: note.trim() };
}

module.exports = { normalizeFuelLogInput };
