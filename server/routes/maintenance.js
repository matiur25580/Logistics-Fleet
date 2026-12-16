const r = require('express').Router();
const FuelLog = require('../models/FuelLog');
const Vehicle = require('../models/Vehicle');
const {authorize}=require('../middleware/auth');
const { normalizeFuelLogInput } = require('../utils/maintenanceValidation');

r.post('/fuel',authorize('Admin','FleetManager'),async (req,res)=>{
  const input=normalizeFuelLogInput(req.body||{});
  if(!input)return res.status(400).json({message:'Provide a valid vehicle, date, positive fuel quantity, non-negative cost and odometer.'});
  try {
    const { createFuelLogSafely } = require('../utils/fuelLogTransaction');
    const log=await createFuelLogSafely({Vehicle,FuelLog,input});
    return res.status(201).json(log);
  } catch(error) {
    const status=error.statusCode||500;
    return res.status(status).json({message:status===500?'Unable to save fuel log':error.message});
  }
});
const { parseFuelHistoryPagination } = require('../utils/fuelHistoryPagination');
r.get('/fuel/:vehicleId/history',authorize('Admin','FleetManager'),async (req,res)=>{
  const vehicleId=req.params.vehicleId;
  if(!isVehicleId(vehicleId))return res.status(400).json({message:'Invalid vehicle id'});
  const pagination=parseFuelHistoryPagination(req.query);
  if(!pagination)return res.status(400).json({message:'Page must be a positive integer and limit must be between 1 and 100.'});
  try {
    const filter={vehicle:vehicleId};
    const [items,totalItems]=await Promise.all([
      FuelLog.find(filter).sort({date:-1,_id:-1}).skip(pagination.skip).limit(pagination.limit),
      FuelLog.countDocuments(filter)
    ]);
    const totalPages=Math.ceil(totalItems/pagination.limit);
    return res.json({
      items,
      pagination:{
        page:pagination.page,
        limit:pagination.limit,
        totalItems,
        totalPages,
        hasPreviousPage:pagination.page>1,
        hasNextPage:pagination.page<totalPages
      }
    });
  } catch(error) {
    return res.status(500).json({message:'Unable to retrieve fuel history'});
  }
});
r.get('/fuel/:vehicleId',authorize('Admin','FleetManager'),async (req,res)=>{res.json(await FuelLog.find({vehicle:req.params.vehicleId}).sort({date:-1}).limit(100));});
const { normalizeServiceUpdate, isVehicleId } = require('../utils/serviceScheduleValidation');

r.put('/service/:vehicleId',authorize('Admin','FleetManager'),async (req,res)=>{
  const vehicleId=req.params.vehicleId;
  if(!isVehicleId(vehicleId))return res.status(400).json({message:'Invalid vehicle id'});
  const update=normalizeServiceUpdate(req.body||{});
  if(!update)return res.status(400).json({message:'Provide a valid service due date or non-negative odometer.'});
  const filter={_id:vehicleId};
  if(Object.prototype.hasOwnProperty.call(update,'odometer')){
    filter.$or=[{odometer:{$lte:update.odometer}},{odometer:{$exists:false}},{odometer:null}];
  }
  try {
    const v=await Vehicle.findOneAndUpdate(filter,{$set:update},{new:true,runValidators:true});
    if(v)return res.json(v);
    const exists=await Vehicle.exists({_id:vehicleId});
    if(!exists)return res.status(404).json({message:'Vehicle not found'});
    return res.status(409).json({message:'Odometer cannot move backwards. Refresh and retry.'});
  } catch(e) {
    return res.status(400).json({message:'Invalid service schedule update'});
  }
});
r.get('/due',authorize('Admin','FleetManager'),async (req,res)=>{
  const soon=new Date(Date.now()+7*864e5);
  const dueFilter={$or:[{nextServiceDue:{$lte:soon}},{nextServiceDue:null}]};
  const vehicles=await Vehicle.find(dueFilter).sort({nextServiceDue:1,_id:1}).limit(100);
  return res.json(vehicles);
});
module.exports = r;
