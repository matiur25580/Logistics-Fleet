const FLEET_LOCATION_VIEWER_ROLES = new Set(['Admin', 'FleetManager']);

function canViewFleetLocation(role) {
  return FLEET_LOCATION_VIEWER_ROLES.has(role);
}

function isValidDriverLocation(user, data) {
  if (!user || user.role !== 'Driver' || !data) return false;
  const lat = Number(data.lat);
  const lng = Number(data.lng);
  return Number.isFinite(lat) && Number.isFinite(lng) &&
    lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}

module.exports = { canViewFleetLocation, isValidDriverLocation };
