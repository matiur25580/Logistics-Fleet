const {updateVehicleStatusSafely}=require('../utils/vehicleStatusUpdate');

function query(value) {
  return {
    select:jest.fn().mockReturnThis(),
    session:jest.fn().mockResolvedValue(value),
  };
}

function setup({vehicle={_id:'vehicle-1',status:'Idle'},activeTrip=null,updated={_id:'vehicle-1',status:'Active'}}={}) {
  const session={withTransaction:jest.fn(async callback=>callback()),endSession:jest.fn()};
  const mongoose={isValidObjectId:jest.fn(value=>value==='507f1f77bcf86cd799439011'),startSession:jest.fn().mockResolvedValue(session)};
  const Trip={exists:jest.fn().mockReturnValue({session:jest.fn().mockResolvedValue(activeTrip)})};
  const Vehicle={
    findById:jest.fn().mockReturnValue(query(vehicle)),
    findOneAndUpdate:jest.fn().mockResolvedValue(updated),
  };
  return {mongoose,session,Trip,Vehicle};
}

const vehicleId='507f1f77bcf86cd799439011';

describe('transactional vehicle status updates',()=>{
  test('updates a vehicle with no active trip inside a transaction',async()=>{
    const models=setup();
    const updated=await updateVehicleStatusSafely({...models,vehicleId,status:'Active'});
    expect(updated).toEqual({_id:'vehicle-1',status:'Active'});
    expect(models.Vehicle.findOneAndUpdate).toHaveBeenCalledWith(
      {_id:vehicleId,status:'Idle'},
      {$set:{status:'Active'}},
      {new:true,runValidators:true,session:models.session}
    );
    expect(models.session.endSession).toHaveBeenCalled();
  });

  test('allows OnTrip only when an ongoing trip exists',async()=>{
    const models=setup({vehicle:{_id:'vehicle-1',status:'OnTrip'},activeTrip:{_id:'trip-1'},updated:{_id:'vehicle-1',status:'OnTrip'}});
    await updateVehicleStatusSafely({...models,vehicleId,status:'OnTrip'});
    expect(models.Trip.exists).toHaveBeenCalledWith({vehicle:vehicleId,status:'OnGoing'});
  });

  test('rejects setting OnTrip when no ongoing trip exists',async()=>{
    const models=setup();
    await expect(updateVehicleStatusSafely({...models,vehicleId,status:'OnTrip'})).rejects.toMatchObject({statusCode:409});
    expect(models.Vehicle.findOneAndUpdate).not.toHaveBeenCalled();
    expect(models.session.endSession).toHaveBeenCalled();
  });

  test('rejects non-OnTrip states while a trip is ongoing',async()=>{
    const models=setup({vehicle:{_id:'vehicle-1',status:'OnTrip'},activeTrip:{_id:'trip-1'}});
    await expect(updateVehicleStatusSafely({...models,vehicleId,status:'Maintenance'})).rejects.toMatchObject({statusCode:409});
    expect(models.Vehicle.findOneAndUpdate).not.toHaveBeenCalled();
  });

  test('returns conflict when vehicle state changed after it was read',async()=>{
    const models=setup({updated:null});
    await expect(updateVehicleStatusSafely({...models,vehicleId,status:'Active'})).rejects.toMatchObject({statusCode:409});
    expect(models.session.endSession).toHaveBeenCalled();
  });

  test('rejects invalid ids without opening a session',async()=>{
    const models=setup();
    await expect(updateVehicleStatusSafely({...models,vehicleId:'invalid',status:'Active'})).rejects.toMatchObject({statusCode:400});
    expect(models.mongoose.startSession).not.toHaveBeenCalled();
  });

  test('returns not found for missing vehicles',async()=>{
    const models=setup({vehicle:null});
    await expect(updateVehicleStatusSafely({...models,vehicleId,status:'Active'})).rejects.toMatchObject({statusCode:404});
    expect(models.Trip.exists).not.toHaveBeenCalled();
    expect(models.session.endSession).toHaveBeenCalled();
  });
});
