const { parseFuelHistoryPagination } = require('../utils/fuelHistoryPagination');

describe('fuel history pagination', () => {
  test('uses safe defaults', () => {
    expect(parseFuelHistoryPagination({})).toEqual({ page: 1, limit: 25, skip: 0 });
  });

  test('calculates offsets and accepts the maximum page size', () => {
    expect(parseFuelHistoryPagination({ page: '3', limit: '100' })).toEqual({
      page: 3, limit: 100, skip: 200,
    });
  });

  test.each([
    ['zero page', { page: '0' }],
    ['negative page', { page: '-1' }],
    ['fractional page', { page: '1.5' }],
    ['non-numeric page', { page: 'abc' }],
    ['zero limit', { limit: '0' }],
    ['limit above maximum', { limit: '101' }],
    ['array query value', { page: ['1'] }],
    ['unsafe integer', { page: '9007199254740992' }],
  ])('rejects %s', (_label, query) => {
    expect(parseFuelHistoryPagination(query)).toBeNull();
  });
});
