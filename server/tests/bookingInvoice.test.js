const { formatInvoiceDate, buildBookingInvoiceDetails } = require('../utils/bookingInvoice');

describe('booking invoice details', () => {
  test('uses the persisted booking creation date, not the download date', () => {
    expect(formatInvoiceDate('2026-12-01T10:30:00.000Z')).toBe('01/12/2026');
  });

  test('renders amount and payment state alongside shipment details', () => {
    expect(buildBookingInvoiceDetails({
      invoiceNo: 'INV-100',
      createdAt: '2026-12-01T10:30:00.000Z',
      clientName: 'Ada Lovelace',
      from: 'London',
      to: 'Paris',
      goods: 'Books',
      weight: '10kg',
      status: 'Delivered',
      amount: 1250.5,
      paymentStatus: 'Partial',
    })).toEqual({
      invoiceNo: 'INV-100',
      invoiceDate: '01/12/2026',
      clientName: 'Ada Lovelace',
      from: 'London',
      to: 'Paris',
      goods: 'Books',
      weight: '10kg',
      bookingStatus: 'Delivered',
      amount: '1250.50',
      paymentStatus: 'Partial',
    });
  });

  test('uses explicit legacy-safe defaults for missing billing and date fields', () => {
    expect(buildBookingInvoiceDetails({})).toMatchObject({
      invoiceNo: 'INVOICE',
      invoiceDate: 'Not available',
      bookingStatus: 'Pending',
      amount: '0.00',
      paymentStatus: 'Unpaid',
    });
  });

  test('does not render invalid or negative amounts as invoice totals', () => {
    expect(buildBookingInvoiceDetails({ amount: -1 }).amount).toBe('0.00');
    expect(buildBookingInvoiceDetails({ amount: 'not-a-number' }).amount).toBe('0.00');
  });
});
