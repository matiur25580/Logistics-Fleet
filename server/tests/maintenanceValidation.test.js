const { normalizeFuelLogInput } = require('../utils/maintenanceValidation');

describe('fuel log input validation', () => {
  const valid = {
    vehicle: '507f1f77bcf86cd799439011',
    date: '2026-12-16T10:00:00.000Z',
    liters: 42.5,
    cost: 3100,
    odometer: 12500,
    note: 'Highway refuel',
    vehicleNo: 'ATTACKER-CONTROLLED',
    createdAt: '2000-01-01T00:00:00.000Z',
  };

  test('accepts supported values and ignores client-controlled metadata', () => {
    expect(normalizeFuelLogInput(valid)).toEqual({
      vehicle: valid.vehicle,
      date: new Date(valid.date),
      liters: 42.5,
      cost: 3100,
      odometer: 12500,
      note: 'Highway refuel',
    });
  });

  test.each([
    ['invalid vehicle id', { vehicle: 'not-an-id' }],
    ['zero fuel quantity', { liters: 0 }],
    ['negative fuel quantity', { liters: -1 }],
    ['negative cost', { cost: -1 }],
    ['negative odometer', { odometer: -1 }],
    ['non-finite amount', { cost: Infinity }],
    ['invalid date', { date: 'not-a-date' }],
    ['non-string note', { note: 123 }],
    ['oversized note', { note: 'x'.repeat(501) }],
  ])('rejects %s', (_label, override) => {
    expect(normalizeFuelLogInput({ ...valid, ...override })).toBeNull();
  });

  test('rejects non-object payloads', () => {
    expect(normalizeFuelLogInput(null)).toBeNull();
    expect(normalizeFuelLogInput([])).toBeNull();
  });
});
