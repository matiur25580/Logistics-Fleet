const { normalizeServiceUpdate, isVehicleId } = require('../utils/serviceScheduleValidation');

describe('service schedule update validation', () => {
  test('accepts only supported service fields', () => {
    expect(normalizeServiceUpdate({
      nextServiceDue: '2027-01-15T00:00:00.000Z',
      odometer: 15000,
      status: 'OnTrip',
      driver: 'attacker-controlled',
    })).toEqual({
      nextServiceDue: new Date('2027-01-15T00:00:00.000Z'),
      odometer: 15000,
    });
  });

  test('allows updating either supported field independently', () => {
    expect(normalizeServiceUpdate({ odometer: 0 })).toEqual({ odometer: 0 });
    expect(normalizeServiceUpdate({ nextServiceDue: '2027-01-15' })).toEqual({
      nextServiceDue: new Date('2027-01-15'),
    });
  });

  test.each([
    ['missing fields', {}],
    ['null payload', null],
    ['array payload', []],
    ['invalid date', { nextServiceDue: 'not-a-date' }],
    ['non-string date', { nextServiceDue: 123 }],
    ['negative odometer', { odometer: -1 }],
    ['non-finite odometer', { odometer: Infinity }],
    ['string odometer', { odometer: '15000' }],
  ])('rejects %s', (_label, payload) => {
    expect(normalizeServiceUpdate(payload)).toBeNull();
  });

  test('validates MongoDB vehicle ids', () => {
    expect(isVehicleId('507f1f77bcf86cd799439011')).toBe(true);
    expect(isVehicleId('not-an-id')).toBe(false);
    expect(isVehicleId(null)).toBe(false);
  });
});
