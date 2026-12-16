const { getVehicleStatusTransition } = require('../utils/tripVehicleStatus');

describe('trip and vehicle lifecycle synchronization', () => {
  test('marks an available vehicle OnTrip when a scheduled trip starts', () => {
    expect(getVehicleStatusTransition('Scheduled', 'OnGoing')).toEqual({
      from: ['Active', 'Idle'],
      to: 'OnTrip',
    });
  });

  test.each(['Delivered', 'Cancelled'])('releases an OnTrip vehicle when a trip becomes %s', (status) => {
    expect(getVehicleStatusTransition('OnGoing', status)).toEqual({
      from: ['OnTrip'],
      to: 'Idle',
    });
  });

  test('does not change vehicle state when a scheduled trip is cancelled', () => {
    expect(getVehicleStatusTransition('Scheduled', 'Cancelled')).toBeNull();
  });

  test('does not change vehicle state for invalid or terminal transitions', () => {
    expect(getVehicleStatusTransition('Delivered', 'Scheduled')).toBeNull();
    expect(getVehicleStatusTransition('Unknown', 'OnGoing')).toBeNull();
  });
});
