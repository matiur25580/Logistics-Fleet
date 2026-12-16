const { createInvoiceNumber } = require('../utils/invoiceNumber');

describe('booking invoice number generation', () => {
  test('combines a timestamp with a UUID-derived suffix', () => {
    expect(createInvoiceNumber(
      () => 1797422400000,
      () => '12345678-90ab-cdef-1234-567890abcdef'
    )).toBe('INV-1797422400000-1234567890AB');
  });

  test('produces different invoice numbers for bookings created in the same millisecond', () => {
    const now = () => 1797422400000;
    const ids = [
      'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
      'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    ];
    expect(createInvoiceNumber(now, () => ids[0])).not.toBe(createInvoiceNumber(now, () => ids[1]));
  });

  test('rejects invalid timestamps rather than creating malformed invoice identifiers', () => {
    expect(() => createInvoiceNumber(() => -1, () => '12345678-90ab-cdef-1234-567890abcdef')).toThrow(TypeError);
    expect(() => createInvoiceNumber(() => NaN, () => '12345678-90ab-cdef-1234-567890abcdef')).toThrow(TypeError);
  });

  test('rejects malformed UUID output', () => {
    expect(() => createInvoiceNumber(() => 1797422400000, () => 'not-a-uuid')).toThrow(TypeError);
  });
});
