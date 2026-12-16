function policyError(message,statusCode) {
  return Object.assign(new Error(message),{statusCode});
}

function buildTripConflictFilter(payload) {
  const filter={
    status:{$in:['Scheduled','OnGoing']},
    $or:[{vehicle:payload.vehicle},{driver:payload.driver}]
  };
  if(payload.startDate&&payload.endDate) {
    filter.$and=[{$or:[
      {startDate:{$lt:payload.endDate},endDate:{$gt:payload.startDate}},
      {startDate:{$exists:false}},
      {endDate:{$exists:false}}
    ]}];
  }
  return filter;
}

async function createScheduledTrip({mongoose,Trip,Vehicle,User,payload}) {
  const session=await mongoose.startSession();
  let created;
  try {
    await session.withTransaction(async()=>{
      const vehicle=await Vehicle.findById(payload.vehicle).select('_id status driver').session(session);
      const driver=await User.findOne({_id:payload.driver,role:'Driver'}).select('_id').session(session);
      if(!vehicle)throw policyError('Vehicle not found',404);
      if(!driver)throw policyError('Assigned account must be a Driver',400);
      if(!['Active','Idle'].includes(vehicle.status))throw policyError('Vehicle is not available for a new trip',409);
      if(vehicle.driver&&String(vehicle.driver)!==String(payload.driver))throw policyError('Driver does not match the vehicle assignment',409);

      // These writes serialize transactions sharing either resource. MongoDB retries
      // a transaction that loses a write conflict, after which the conflict query
      // observes the trip committed by the winning request.
      const vehicleLock=await Vehicle.updateOne(
        {_id:payload.vehicle,status:{$in:['Active','Idle']},$or:[
          {driver:payload.driver},{driver:null},{driver:{$exists:false}}
        ]},
        {$inc:{tripScheduleVersion:1}},
        {session,runValidators:true}
      );
      const driverLock=await User.updateOne(
        {_id:payload.driver,role:'Driver'},
        {$inc:{tripScheduleVersion:1}},
        {session,runValidators:true}
      );
      if(vehicleLock.matchedCount!==1)throw policyError('Vehicle availability changed while scheduling. Refresh and try again.',409);
      if(driverLock.matchedCount!==1)throw policyError('Driver availability changed while scheduling. Refresh and try again.',409);

      const conflict=await Trip.exists(buildTripConflictFilter(payload)).session(session);
      if(conflict)throw policyError('Vehicle or driver already has a conflicting scheduled or ongoing trip',409);

      const trips=await Trip.create([payload],{session});
      created=trips[0];
    });
    return created;
  } finally {
    await session.endSession();
  }
}

module.exports={buildTripConflictFilter,createScheduledTrip};
