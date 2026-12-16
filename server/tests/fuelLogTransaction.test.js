const { createFuelLogSafely } = require('../utils/fuelLogTransaction');

function setup({ vehicle = { _id: 'vehicle-id', vehicleNumber: 'TRK-01', odometer: 100 }, updated = { _id: 'vehicle-id' } } = {}) {
  const session = { withTransaction: jest.fn(async (callback) => callback()), endSession: jest.fn(async () => {}) };
  const mongoose = { startSession: jest.fn(async () => session) };
  const vehicleQuery = { select: jest.fn().mockReturnThis(), session: jest.fn().mockResolvedValue(vehicle) };
  const Vehicle = {
    findById: jest.fn(() => vehicleQuery),
    findOneAndUpdate: jest.fn().mockResolvedValue(updated),
  };
  const log = { _id: 'log-id', vehicleNo: 'TRK-01' };
  const FuelLog = { create: jest.fn().mockResolvedValue([log]) };
  return { mongoose, session, Vehicle, FuelLog, log, vehicleQuery };
}

const input = { vehicle: '507f1f77bcf86cd799439011', date: new Date('2026-12-16'), liters: 20, cost: 1000, odometer: 150 };

describe('transactional fuel log and odometer update', () => {
  test('creates the log and advances odometer in the same transaction', async () => {
    const mocks = setup();
    await expect(createFuelLogSafely({ ...mocks, input })).resolves.toBe(mocks.log);
    expect(mocks.FuelLog.create).toHaveBeenCalledWith(
      [{ ...input, vehicleNo: 'TRK-01' }],
      { session: mocks.session },
    );
    expect(mocks.Vehicle.findOneAndUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ _id: 'vehicle-id' }),
      { $set: { odometer: 150 } },
      { new: true, session: mocks.session },
    );
    expect(mocks.session.endSession).toHaveBeenCalled();
  });

  test('does not create a log for a missing vehicle', async () => {
    const mocks = setup({ vehicle: null });
    await expect(createFuelLogSafely({ ...mocks, input })).rejects.toMatchObject({ statusCode: 404 });
    expect(mocks.FuelLog.create).not.toHaveBeenCalled();
  });

  test('rejects an odometer regression before creating a log', async () => {
    const mocks = setup({ vehicle: { _id: 'vehicle-id', vehicleNumber: 'TRK-01', odometer: 200 } });
    await expect(createFuelLogSafely({ ...mocks, input })).rejects.toMatchObject({ statusCode: 409 });
    expect(mocks.FuelLog.create).not.toHaveBeenCalled();
  });

  test('aborts the transaction if the conditional odometer update loses a race', async () => {
    const mocks = setup({ updated: null });
    await expect(createFuelLogSafely({ ...mocks, input })).rejects.toMatchObject({ statusCode: 409 });
    expect(mocks.session.endSession).toHaveBeenCalled();
  });

  test('ends the session when transaction execution throws', async () => {
    const mocks = setup();
    mocks.session.withTransaction.mockRejectedValue(new Error('transaction failed'));
    await expect(createFuelLogSafely({ ...mocks, input })).rejects.toThrow('transaction failed');
    expect(mocks.session.endSession).toHaveBeenCalled();
  });
});
