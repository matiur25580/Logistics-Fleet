const {buildTripConflictFilter,createScheduledTrip}=require('../utils/tripScheduling');

function makeQuery(value) {
  return {
    select:jest.fn().mockReturnThis(),
    session:jest.fn().mockResolvedValue(value),
  };
}

function setup({vehicle={_id:'vehicle-1',status:'Idle'},driver={_id:'driver-1'},conflict=null,vehicleLockCount=1,driverLockCount=1}={}) {
  const session={withTransaction:jest.fn(async callback=>callback()),endSession:jest.fn()};
  const mongoose={startSession:jest.fn().mockResolvedValue(session)};
  const Trip={
    exists:jest.fn().mockReturnValue({session:jest.fn().mockResolvedValue(conflict)}),
    create:jest.fn().mockResolvedValue([{_id:'trip-1',status:'Scheduled'}]),
  };
  const Vehicle={
    findById:jest.fn().mockReturnValue(makeQuery(vehicle)),
    updateOne:jest.fn().mockResolvedValue({matchedCount:vehicleLockCount}),
  };
  const User={
    findOne:jest.fn().mockReturnValue(makeQuery(driver)),
    updateOne:jest.fn().mockResolvedValue({matchedCount:driverLockCount}),
  };
  return {mongoose,session,Trip,Vehicle,User};
}

const payload={
  vehicle:'507f1f77bcf86cd799439011',
  driver:'507f1f77bcf86cd799439012',
  from:'Warehouse A',
  to:'Customer B',
  startDate:new Date('2027-01-10T08:00:00.000Z'),
  endDate:new Date('2027-01-10T12:00:00.000Z'),
  status:'Scheduled',
};

describe('trip scheduling reservations',()=>{
  test('creates a trip inside a transaction after locking both resources',async()=>{
    const models=setup();
    const created=await createScheduledTrip({...models,payload});

    expect(created).toEqual({_id:'trip-1',status:'Scheduled'});
    expect(models.session.withTransaction).toHaveBeenCalledTimes(1);
    expect(models.User.findOne).toHaveBeenCalledWith({_id:payload.driver,role:'Driver'});
    expect(models.Vehicle.updateOne).toHaveBeenCalledWith(
      expect.objectContaining({_id:payload.vehicle,status:{$in:['Active','Idle']}}),
      {$inc:{tripScheduleVersion:1}},
      expect.objectContaining({session:models.session,runValidators:true})
    );
    expect(models.User.updateOne).toHaveBeenCalledWith(
      {_id:payload.driver,role:'Driver'},
      {$inc:{tripScheduleVersion:1}},
      expect.objectContaining({session:models.session,runValidators:true})
    );
    expect(models.Trip.create).toHaveBeenCalledWith([payload],{session:models.session});
    expect(models.session.endSession).toHaveBeenCalled();
  });

  test('rejects an existing overlapping trip and does not create another',async()=>{
    const models=setup({conflict:{_id:'existing-trip'}});
    await expect(createScheduledTrip({...models,payload})).rejects.toMatchObject({statusCode:409});
    expect(models.Trip.create).not.toHaveBeenCalled();
    expect(models.session.endSession).toHaveBeenCalled();
  });

  test('fails closed when a conditional resource lock is lost',async()=>{
    const models=setup({vehicleLockCount:0});
    await expect(createScheduledTrip({...models,payload})).rejects.toMatchObject({statusCode:409});
    expect(models.Trip.exists).not.toHaveBeenCalled();
    expect(models.Trip.create).not.toHaveBeenCalled();
  });

  test('fails closed when the driver reservation cannot be acquired',async()=>{
    const models=setup({driverLockCount:0});
    await expect(createScheduledTrip({...models,payload})).rejects.toMatchObject({statusCode:409});
    expect(models.Trip.exists).not.toHaveBeenCalled();
    expect(models.Trip.create).not.toHaveBeenCalled();
    expect(models.session.endSession).toHaveBeenCalled();
  });

  test('rejects accounts that are not drivers',async()=>{
    const models=setup({driver:null});
    await expect(createScheduledTrip({...models,payload})).rejects.toMatchObject({statusCode:400});
    expect(models.Vehicle.updateOne).not.toHaveBeenCalled();
    expect(models.Trip.create).not.toHaveBeenCalled();
  });

  test('rejects unavailable vehicles before acquiring reservations',async()=>{
    const models=setup({vehicle:{_id:'vehicle-1',status:'Maintenance'}});
    await expect(createScheduledTrip({...models,payload})).rejects.toMatchObject({statusCode:409});
    expect(models.Vehicle.updateOne).not.toHaveBeenCalled();
    expect(models.Trip.create).not.toHaveBeenCalled();
  });

  test('rejects a vehicle assigned to a different driver before acquiring reservations',async()=>{
    const models=setup({vehicle:{_id:'vehicle-1',status:'Idle',driver:'another-driver'}});
    await expect(createScheduledTrip({...models,payload})).rejects.toMatchObject({statusCode:409});
    expect(models.Vehicle.updateOne).not.toHaveBeenCalled();
    expect(models.User.updateOne).not.toHaveBeenCalled();
    expect(models.Trip.create).not.toHaveBeenCalled();
    expect(models.session.endSession).toHaveBeenCalled();
  });

  test('always ends the MongoDB session when resource validation fails',async()=>{
    const models=setup({vehicle:null});
    await expect(createScheduledTrip({...models,payload})).rejects.toMatchObject({statusCode:404});
    expect(models.session.endSession).toHaveBeenCalled();
  });
});

describe('trip conflict filter',()=>{
  test('checks vehicle and driver conflicts and conservatively blocks legacy undated trips',()=>{
    const filter=buildTripConflictFilter(payload);
    expect(filter.status).toEqual({$in:['Scheduled','OnGoing']});
    expect(filter.$or).toEqual([{vehicle:payload.vehicle},{driver:payload.driver}]);
    expect(filter.$and[0].$or).toEqual([
      {startDate:{$lt:payload.endDate},endDate:{$gt:payload.startDate}},
      {startDate:{$exists:false}},
      {endDate:{$exists:false}},
    ]);
  });

  test('uses conservative resource conflicts when no date range is supplied',()=>{
    const filter=buildTripConflictFilter({...payload,startDate:undefined,endDate:undefined});
    expect(filter.$and).toBeUndefined();
  });
});
