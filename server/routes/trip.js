const express=require('express');
const mongoose=require('mongoose');
const Trip=require('../models/Trip');
const Vehicle=require('../models/Vehicle');
const User=require('../models/User');
const {authorize}=require('../middleware/auth');
const {canTransitionTripStatus}=require('../utils/tripPolicy');
const {buildTripCreatePayload}=require('../utils/tripCreatePolicy');
const {getVehicleStatusTransition}=require('../utils/tripVehicleStatus');
const r=express.Router();

r.post('/create',authorize('Admin','FleetManager'),async(req,res)=>{
  try {
    const payload=buildTripCreatePayload(req.body||{});
    if(!payload)return res.status(400).json({message:'Provide valid vehicle, driver, route and optional trip dates.'});
    const [vehicle,driver]=await Promise.all([
      Vehicle.findById(payload.vehicle).select('_id status driver'),
      User.findOne({_id:payload.driver,role:'Driver'}).select('_id')
    ]);
    if(!vehicle)return res.status(404).json({message:'Vehicle not found'});
    if(!driver)return res.status(400).json({message:'Assigned account must be a Driver'});
    if(['Maintenance','OnTrip'].includes(vehicle.status))return res.status(409).json({message:'Vehicle is not available for a new trip'});
    if(vehicle.driver&&String(vehicle.driver)!==String(payload.driver))return res.status(409).json({message:'Driver does not match the vehicle assignment'});
    const conflictFilter={
      status:{$in:['Scheduled','OnGoing']},
      $or:[{vehicle:payload.vehicle},{driver:payload.driver}]
    };
    if(payload.startDate&&payload.endDate){
      conflictFilter.$and=[{$or:[
        {startDate:{$lt:payload.endDate},endDate:{$gt:payload.startDate}},
        {startDate:{$exists:false}},
        {endDate:{$exists:false}}
      ]}];
    }
    const conflict=await Trip.exists(conflictFilter);
    if(conflict)return res.status(409).json({message:'Vehicle or driver already has a conflicting scheduled or ongoing trip'});
    const t=await Trip.create(payload);
    return res.status(201).json({message:'Trip created successfully',success:true,t});
  } catch(e) {
    return res.status(400).json({message:'Invalid trip details'});
  }
});
r.get('/all',authorize('Admin','FleetManager','Driver'),async(req,res)=>{
  const filter=req.user.role==='Driver'?{driver:req.user._id}:{};
  const t=await Trip.find(filter).populate('vehicle driver');
  return res.json(t);
});
r.put('/status/:id',authorize('Admin','FleetManager','Driver'),async(req,res)=>{
  let session;
  try {
    if(!mongoose.isValidObjectId(req.params.id))return res.status(400).json({message:'Invalid trip id'});
    if(!['Scheduled','OnGoing','Delivered','Cancelled'].includes(req.body?.status))return res.status(400).json({message:'Invalid trip status'});
    session=await mongoose.startSession();
    let updated;
    await session.withTransaction(async()=>{
      const current=await Trip.findById(req.params.id).session(session);
      if(!current)throw Object.assign(new Error('Trip not found'),{statusCode:404});
      if(req.user.role==='Driver'&&String(current.driver)!==String(req.user._id))throw Object.assign(new Error('You can only update your assigned trips'),{statusCode:403});
      if(!canTransitionTripStatus(current.status,req.body.status))throw Object.assign(new Error('Trip status transition is not allowed'),{statusCode:409});
      const filter={_id:current._id,status:current.status};
      if(req.user.role==='Driver')filter.driver=req.user._id;
      updated=await Trip.findOneAndUpdate(filter,{$set:{status:req.body.status}},{new:true,runValidators:true,session});
      if(!updated)throw Object.assign(new Error('Trip was changed by another request. Refresh and try again.'),{statusCode:409});

      const vehicleTransition=getVehicleStatusTransition(current.status,req.body.status);
      if(vehicleTransition){
        const vehicleResult=await Vehicle.updateOne(
          {_id:current.vehicle,status:{$in:vehicleTransition.from}},
          {$set:{status:vehicleTransition.to}},
          {session,runValidators:true}
        );
        if(vehicleResult.matchedCount!==1)throw Object.assign(new Error('Vehicle state no longer permits this trip transition. Refresh and reconcile the fleet status.'),{statusCode:409});
      }
    });
    return res.json({message:'Trip and vehicle status updated successfully',success:true,t:updated});
  } catch(e) {
    const status=e.statusCode||500;
    return res.status(status).json({message:status===500?'Unable to update trip status':e.message});
  } finally {
    if(session)await session.endSession();
  }
});
r.delete('/:id',authorize('Admin','FleetManager'),async(req,res)=>{
  try {
    if(!require('mongoose').isValidObjectId(req.params.id))return res.status(400).json({message:'Invalid trip id'});
    // Only terminal trips may be deleted; the status predicate makes the guard atomic.
    const t=await Trip.findOneAndDelete({_id:req.params.id,status:{$in:['Delivered','Cancelled']}});
    if(t)return res.json({message:'Trip deleted successfully',success:true});
    const existing=await Trip.findById(req.params.id).select('status');
    if(!existing)return res.status(404).json({message:'Trip not found'});
    return res.status(409).json({message:'Scheduled or ongoing trips cannot be deleted'});
  } catch(e) {
    return res.status(500).json({message:'Unable to delete trip'});
  }
});
module.exports=r;
