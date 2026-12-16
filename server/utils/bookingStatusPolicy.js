const BOOKING_STATUS_TRANSITIONS = {
  Pending: ['Approved', 'Rejected', 'Cancelled'],
  Approved: ['Confirmed', 'Rejected', 'Cancelled'],
  Confirmed: ['OnGoing', 'Cancelled'],
  OnGoing: ['Delivered', 'Cancelled'],
  Delivered: [],
  Rejected: [],
  Cancelled: [],
};

function canTransitionBookingStatus(currentStatus, nextStatus) {
  return Array.isArray(BOOKING_STATUS_TRANSITIONS[currentStatus]) &&
    BOOKING_STATUS_TRANSITIONS[currentStatus].includes(nextStatus);
}

module.exports = { BOOKING_STATUS_TRANSITIONS, canTransitionBookingStatus };
