const { authorize } = require('../middleware/auth');
const { isValidDriverLocation, canViewFleetLocation } = require('../utils/fleetLocationPolicy');

function runAuthorization(roles, user, body = {}) {
  const req = { user, body };
  const res = {
    statusCode: 200,
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.payload = payload; return this; },
  };
  let continued = false;
  authorize(...roles)(req, res, () => { continued = true; });
  return { res, continued };
}

describe('critical authorization boundaries', () => {
  test('anonymous requests cannot perform business writes', () => {
    expect(runAuthorization(['Admin', 'FleetManager'], null).res.statusCode).toBe(401);
  });

  test('a client cannot elevate privileges by sending role=Admin', () => {
    const result = runAuthorization(['Admin'], { role: 'Client' }, { role: 'Admin' });
    expect(result.res.statusCode).toBe(403);
    expect(result.continued).toBe(false);
  });

  test('cross-role business writes are denied', () => {
    const result = runAuthorization(['Admin', 'FleetManager'], { role: 'WarehouseManager' });
    expect(result.res.statusCode).toBe(403);
    expect(result.continued).toBe(false);
  });

  test('audit clearing is Admin-only', () => {
    expect(runAuthorization(['Admin'], { role: 'FleetManager' }).res.statusCode).toBe(403);
    expect(runAuthorization(['Admin'], { role: 'Admin' }).continued).toBe(true);
  });

  test('only Driver identities can publish in-range GPS coordinates', () => {
    expect(isValidDriverLocation({ role: 'Driver' }, { lat: 22.57, lng: 88.36 })).toBe(true);
    expect(isValidDriverLocation({ role: 'Client' }, { lat: 22.57, lng: 88.36 })).toBe(false);
    expect(isValidDriverLocation({ role: 'Driver' }, { lat: 999, lng: 88.36 })).toBe(false);
    expect(isValidDriverLocation({ role: 'Driver' }, { lat: 22.57, lng: 'NaN' })).toBe(false);
    expect(isValidDriverLocation({ role: 'Driver' }, { lat: 22.57, lng: 88.36, driverId: 'spoofed' })).toBe(true);
  });

  test('only Admin and Fleet Manager sessions can receive precise fleet locations', () => {
    expect(canViewFleetLocation('Admin')).toBe(true);
    expect(canViewFleetLocation('FleetManager')).toBe(true);
    expect(canViewFleetLocation('Client')).toBe(false);
  });
});
