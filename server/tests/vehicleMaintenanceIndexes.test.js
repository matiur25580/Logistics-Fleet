const Vehicle = require('../models/Vehicle');

describe('vehicle maintenance due indexes', () => {
  test('supports due-date ordering with a deterministic id tie-breaker', () => {
    expect(Vehicle.schema.indexes()).toContainEqual([
      { nextServiceDue: 1, _id: 1 },
      {},
    ]);
  });
});
