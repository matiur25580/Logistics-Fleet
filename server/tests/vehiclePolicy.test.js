const { buildVehicleCreatePayload, isVehicleStatus, canSetVehicleStatus } = require('../utils/vehiclePolicy');

describe('vehicle management policy', () => {
  test('vehicle creation allowlists operational fields and ignores privileged fields', () => {
    expect(buildVehicleCreatePayload({
      vehicleNumber: 'WB-01-1234',
      type: 'Truck',
      driver: '65f000000000000000000001',
      status: 'OnTrip',
      lastLocation: { lat: 22.57, lng: 88.36 },
      createdAt: '2000-01-01',
      _id: 'attacker-controlled'
    })).toEqual({
      vehicleNumber: 'WB-01-1234',
      type: 'Truck',
      driver: '65f000000000000000000001'
    });
  });

  test('rejects unknown vehicle states', () => {
    expect(isVehicleStatus('Active')).toBe(true);
    expect(isVehicleStatus('Deleted')).toBe(false);
  });

  test('keeps OnTrip state aligned with an active trip', () => {
    expect(canSetVehicleStatus('OnTrip', true)).toBe(true);
    expect(canSetVehicleStatus('Maintenance', true)).toBe(false);
    expect(canSetVehicleStatus('OnTrip', false)).toBe(false);
    expect(canSetVehicleStatus('Maintenance', false)).toBe(true);
  });
});
