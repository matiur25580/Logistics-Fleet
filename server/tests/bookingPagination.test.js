const { buildBookingPagination, DEFAULT_PAGE, DEFAULT_LIMIT, MAX_LIMIT } = require('../utils/bookingPagination');

describe('booking history pagination', () => {
  test('uses bounded defaults', () => {
    expect(buildBookingPagination({})).toEqual({ page: DEFAULT_PAGE, limit: DEFAULT_LIMIT, skip: 0 });
  });

  test('calculates stable page offsets', () => {
    expect(buildBookingPagination({ page: '3', limit: '20' })).toEqual({ page: 3, limit: 20, skip: 40 });
  });

  test('accepts the maximum page size', () => {
    expect(buildBookingPagination({ limit: String(MAX_LIMIT) }).limit).toBe(MAX_LIMIT);
  });

  test.each([
    { page: '0' }, { page: '-1' }, { page: '1.5' }, { page: 'abc' },
    { page: '9007199254740992' }, { limit: '0' }, { limit: '-2' },
    { limit: '101' }, { limit: '1.2' }, { limit: 'abc' },
    { limit: ['10'] }, { page: ['2'] },
  ])('rejects malformed or out-of-range query values: %o', query => {
    expect(buildBookingPagination(query)).toBeNull();
  });

  test('rejects unsafe page offsets', () => {
    expect(buildBookingPagination({ page: '9007199254740991', limit: '100' })).toBeNull();
  });

  test('rejects non-object query input', () => {
    expect(buildBookingPagination(null)).toBeNull();
    expect(buildBookingPagination([])).toBeNull();
  });
});
