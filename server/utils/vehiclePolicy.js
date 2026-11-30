const VEHICLE_CREATE_FIELDS = ['vehicleNumber','type','capacity','driver','insuranceExpiry','fitnessExpiry','permitExpiry','pollutionExpiry','odometer','nextServiceDue'];
const VEHICLE_STATUSES = ['Active','Maintenance','OnTrip','Idle'];

function buildVehicleCreatePayload(body = {}) {
  const payload = {};
  for (const field of VEHICLE_CREATE_FIELDS) {
    if (body[field] !== undefined) payload[field] = body[field];
  }
  return payload;
}

function isVehicleStatus(status) {
  return VEHICLE_STATUSES.includes(status);
}

function canSetVehicleStatus(status, hasActiveTrip) {
  if (!isVehicleStatus(status)) return false;
  return hasActiveTrip ? status === 'OnTrip' : status !== 'OnTrip';
}

module.exports = { buildVehicleCreatePayload, isVehicleStatus, canSetVehicleStatus };
