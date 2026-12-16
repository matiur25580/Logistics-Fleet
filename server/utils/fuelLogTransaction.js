const mongooseDefault = require('mongoose');

function policyError(message, statusCode) {
  return Object.assign(new Error(message), { statusCode });
}

async function createFuelLogSafely({ mongoose = mongooseDefault, Vehicle, FuelLog, input }) {
  const session = await mongoose.startSession();
  let createdLog;
  try {
    await session.withTransaction(async () => {
      const vehicle = await Vehicle.findById(input.vehicle).select('_id vehicleNumber odometer').session(session);
      if (!vehicle) throw policyError('Vehicle not found', 404);

      if (vehicle.odometer !== undefined && vehicle.odometer !== null && input.odometer < vehicle.odometer) {
        throw policyError('Fuel log odometer cannot be lower than the vehicle odometer', 409);
      }

      const [log] = await FuelLog.create([{ ...input, vehicleNo: vehicle.vehicleNumber }], { session });
      const updated = await Vehicle.findOneAndUpdate(
        {
          _id: vehicle._id,
          $or: [
            { odometer: { $lte: input.odometer } },
            { odometer: { $exists: false } },
            { odometer: null },
          ],
        },
        { $set: { odometer: input.odometer } },
        { new: true, session },
      );
      if (!updated) {
        throw policyError('Vehicle odometer changed concurrently. Refresh and retry.', 409);
      }
      createdLog = log;
    });
    return createdLog;
  } finally {
    await session.endSession();
  }
}

module.exports = { createFuelLogSafely };
