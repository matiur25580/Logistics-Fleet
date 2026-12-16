const { buildTripCreatePayload } = require('../utils/tripCreatePolicy');

describe('trip creation policy', () => {
  const valid = {
    vehicle: '507f1f77bcf86cd799439011',
    driver: '507f1f77bcf86cd799439012',
    from: '  Warehouse A  ',
    to: '  Customer B  ',
    startDate: '2027-01-10T08:00:00.000Z',
    endDate: '2027-01-10T12:00:00.000Z',
    status: 'Delivered',
    podUrl: 'https://evil.invalid',
    createdAt: '2000-01-01',
  };

  test('normalizes supported fields and server-controls initial status', () => {
    expect(buildTripCreatePayload(valid)).toEqual({
      vehicle: valid.vehicle,
      driver: valid.driver,
      from: 'Warehouse A',
      to: 'Customer B',
      startDate: new Date(valid.startDate),
      endDate: new Date(valid.endDate),
      status: 'Scheduled',
    });
  });

  test.each([
    ['missing vehicle', { vehicle: undefined }],
    ['invalid vehicle id', { vehicle: 'not-an-id' }],
    ['invalid driver id', { driver: 'not-an-id' }],
    ['empty origin', { from: '   ' }],
    ['oversized destination', { to: 'x'.repeat(201) }],
    ['invalid start date', { startDate: 'not-a-date' }],
    ['missing end date', { endDate: undefined }],
    ['end before start', { endDate: '2027-01-10T07:59:59.000Z' }],
  ])('rejects %s', (_label, override) => {
    expect(buildTripCreatePayload({ ...valid, ...override })).toBeNull();
  });

  test('rejects non-object payloads', () => {
    expect(buildTripCreatePayload(null)).toBeNull();
    expect(buildTripCreatePayload([])).toBeNull();
  });
});
