const { buildBillingUpdateFilter } = require('../utils/bookingBillingPolicy');

describe('booking billing compare-and-set policy', () => {
  test('matches the observed amount and payment status before updating', () => {
    expect(buildBillingUpdateFilter('booking-id', { amount: 1250, paymentStatus: 'Partial' }, { amount: 1500, paymentStatus: 'Paid' })).toEqual({
      $and: [
        { _id: 'booking-id' },
        { amount: 1250 },
        { paymentStatus: 'Partial' },
      ],
    });
  });

  test('supports legacy documents with default amount and payment status omitted or null', () => {
    expect(buildBillingUpdateFilter('booking-id', { amount: 0, paymentStatus: 'Unpaid' }, { amount: 100 })).toEqual({
      $and: [
        { _id: 'booking-id' },
        { $or: [
          { amount: 0 },
          { amount: { $exists: false } },
          { amount: null },
        ] },
      ],
    });
  });

  test('only adds predicates for fields being changed', () => {
    expect(buildBillingUpdateFilter('booking-id', { amount: 500, paymentStatus: 'Unpaid' }, { paymentStatus: 'Paid' })).toEqual({
      $and: [
        { _id: 'booking-id' },
        { $or: [
          { paymentStatus: 'Unpaid' },
          { paymentStatus: { $exists: false } },
          { paymentStatus: null },
        ] },
      ],
    });
  });
});
