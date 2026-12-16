const { buildDocumentExpiryUpdate, normalizeExpiryWindowDays } = require('../utils/documentPolicy');

describe('vehicle document expiry update policy', () => {
  test('accepts only supported expiry fields and converts values to dates', () => {
    const result = buildDocumentExpiryUpdate({
      insuranceExpiry: '2027-04-30',
      fitnessExpiry: '2027-05-30',
      status: 'Maintenance',
      driver: '65f000000000000000000001',
    });
    expect(result.error).toBeUndefined();
    expect(result.update.insuranceExpiry).toBeInstanceOf(Date);
    expect(result.update.fitnessExpiry).toBeInstanceOf(Date);
    expect(result.update.status).toBeUndefined();
    expect(result.update.driver).toBeUndefined();
  });

  test('allows explicitly clearing an expiry date', () => {
    expect(buildDocumentExpiryUpdate({ permitExpiry: null }).update).toEqual({ permitExpiry: null });
  });

  test('rejects invalid date values and object injection', () => {
    expect(buildDocumentExpiryUpdate({ insuranceExpiry: 'not-a-date' }).error).toMatch(/valid date/);
    expect(buildDocumentExpiryUpdate({ pollutionExpiry: { $ne: null } }).error).toMatch(/valid date/);
  });

  test('rejects requests without supported expiry fields', () => {
    expect(buildDocumentExpiryUpdate({ status: 'Active' }).error).toMatch(/No supported/);
  });
});


describe('vehicle document expiry query window', () => {
  test('defaults to a 30-day window and accepts whole days up to 90', () => {
    expect(normalizeExpiryWindowDays(undefined)).toEqual({ days: 30 });
    expect(normalizeExpiryWindowDays('1')).toEqual({ days: 1 });
    expect(normalizeExpiryWindowDays('90')).toEqual({ days: 90 });
  });

  test.each(['0', '-1', '91', '12days', '1.5', 'Infinity'])('rejects invalid days value %s', (value) => {
    expect(normalizeExpiryWindowDays(value).error).toMatch(/whole number between 1 and 90/);
  });
});
