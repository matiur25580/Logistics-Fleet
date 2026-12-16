const BOOKING_STATUS_TRANSITIONS = {
  Pending: ['Approved', 'Rejected', 'Cancelled'],
  Approved: ['Confirmed', 'Rejected', 'Cancelled'],
  Confirmed: ['OnGoing', 'Delivered', 'Cancelled'],
  OnGoing: ['Delivered', 'Cancelled'],
  Delivered: [],
  Rejected: [],
  Cancelled: [],
};

function canTransitionBookingStatus(currentStatus, nextStatus) {
  return Array.isArray(BOOKING_STATUS_TRANSITIONS[currentStatus]) &&
    BOOKING_STATUS_TRANSITIONS[currentStatus].includes(nextStatus);
}

function buildBookingStatusUpdateFilter(bookingId, currentStatus) {
  const filter = { _id: bookingId };
  if (currentStatus === 'Pending') {
    filter.$or = [
      { status: 'Pending' },
      { status: { $exists: false } },
      { status: null },
    ];
  } else {
    filter.status = currentStatus;
  }
  return filter;
}

module.exports = {
  BOOKING_STATUS_TRANSITIONS,
  canTransitionBookingStatus,
  buildBookingStatusUpdateFilter,
};
