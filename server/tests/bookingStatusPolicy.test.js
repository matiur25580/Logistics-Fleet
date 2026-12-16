const {
  BOOKING_STATUS_TRANSITIONS,
  canTransitionBookingStatus,
  buildBookingStatusUpdateFilter,
} = require('../utils/bookingStatusPolicy');

describe('booking status lifecycle policy', () => {
  test.each([
    ['Pending', 'Approved', true],
    ['Pending', 'Rejected', true],
    ['Pending', 'Cancelled', true],
    ['Approved', 'Confirmed', true],
    ['Approved', 'Cancelled', true],
    ['Confirmed', 'OnGoing', true],
    ['Confirmed', 'Delivered', true],
    ['OnGoing', 'Delivered', true],
    ['OnGoing', 'Cancelled', true],
    ['Delivered', 'Pending', false],
    ['Delivered', 'Cancelled', false],
    ['Rejected', 'Approved', false],
    ['Cancelled', 'Confirmed', false],
    ['Pending', 'Delivered', false],
    ['Unknown', 'Approved', false],
  ])('allows %s -> %s: %s', (current, next, expected) => {
    expect(canTransitionBookingStatus(current, next)).toBe(expected);
  });

  test('defines terminal states with no outgoing transitions', () => {
    expect(BOOKING_STATUS_TRANSITIONS.Delivered).toEqual([]);
    expect(BOOKING_STATUS_TRANSITIONS.Rejected).toEqual([]);
    expect(BOOKING_STATUS_TRANSITIONS.Cancelled).toEqual([]);
  });

  test('builds compare-and-set predicate for ordinary statuses', () => {
    expect(buildBookingStatusUpdateFilter('booking-id', 'OnGoing')).toEqual({
      _id: 'booking-id',
      status: 'OnGoing',
    });
  });

  test('matches legacy pending records without allowing stale updates', () => {
    expect(buildBookingStatusUpdateFilter('booking-id', 'Pending')).toEqual({
      _id: 'booking-id',
      $or: [
        { status: 'Pending' },
        { status: { $exists: false } },
        { status: null },
      ],
    });
  });
});
