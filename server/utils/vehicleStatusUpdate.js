const mongooseDefault=require('mongoose');
const {canSetVehicleStatus}=require('./vehiclePolicy');

function policyError(message,statusCode) {
  return Object.assign(new Error(message),{statusCode});
}

async function updateVehicleStatusSafely({mongoose=mongooseDefault,Trip,Vehicle,vehicleId,status}) {
  if(!mongoose.isValidObjectId(vehicleId))throw policyError('Invalid vehicle id',400);
  const session=await mongoose.startSession();
  let updated;
  try {
    await session.withTransaction(async()=>{
      const vehicle=await Vehicle.findById(vehicleId).select('_id status').session(session);
      if(!vehicle)throw policyError('Vehicle not found',404);

      const hasActiveTrip=Boolean(await Trip.exists({vehicle:vehicleId,status:'OnGoing'}).session(session));
      if(!canSetVehicleStatus(status,hasActiveTrip)) {
        throw policyError('Vehicle status must match its active trip state',409);
      }

      const result=await Vehicle.findOneAndUpdate(
        {_id:vehicleId,status:vehicle.status},
        {$set:{status}},
        {new:true,runValidators:true,session}
      );
      if(!result)throw policyError('Vehicle status changed concurrently. Refresh and retry.',409);
      updated=result;
    });
    return updated;
  } finally {
    await session.endSession();
  }
}

module.exports={updateVehicleStatusSafely};
