const FuelLog = require('../models/FuelLog');

describe('fuel log indexes', () => {
  test('supports stable vehicle-scoped newest-first history pagination', () => {
    const indexes = FuelLog.schema.indexes();
    expect(indexes).toContainEqual([
      { vehicle: 1, date: -1, _id: -1 },
      {},
    ]);
  });
});
