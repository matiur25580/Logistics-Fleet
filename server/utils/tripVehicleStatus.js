// Maps operational trip transitions to the corresponding fleet status mutation.
function getVehicleStatusTransition(currentTripStatus, nextTripStatus) {
  if (currentTripStatus === 'Scheduled' && nextTripStatus === 'OnGoing') {
    return { from: ['Active', 'Idle'], to: 'OnTrip' };
  }
  if (currentTripStatus === 'OnGoing' && ['Delivered', 'Cancelled'].includes(nextTripStatus)) {
    return { from: ['OnTrip'], to: 'Idle' };
  }
  return null;
}

module.exports = { getVehicleStatusTransition };
