const r = require('express').Router();
const mongoose = require('mongoose');
const Vehicle = require('../models/Vehicle');
const {authorize}=require('../middleware/auth');
const {buildDocumentExpiryUpdate, normalizeExpiryWindowDays}=require('../utils/documentPolicy');

r.get('/expiring/list',authorize('Admin','FleetManager'),async (req,res)=>{
  const window=normalizeExpiryWindowDays(req.query.days);
  if(window.error)return res.status(400).json({message:window.error});
  const now=new Date();
  const limit=new Date(now.getTime()+window.days*864e5);
  const expiryFields=['insuranceExpiry','fitnessExpiry','permitExpiry','pollutionExpiry'];
  const filter={$or:expiryFields.map(field=>({[field]:{$ne:null,$lte:limit}}))};
  try {
    const vehicles=await Vehicle.find(filter).sort({vehicleNumber:1}).limit(500);
    const result=[];
    for(const vehicle of vehicles){
      const docs=[['Insurance',vehicle.insuranceExpiry],['Fitness',vehicle.fitnessExpiry],['Permit',vehicle.permitExpiry],['Pollution',vehicle.pollutionExpiry]];
      const expiring=docs.filter(([,expiry])=>expiry&&new Date(expiry)<=limit).map(([name,expiry])=>({name,expiry,overdue:new Date(expiry)<now}));
      if(expiring.length)result.push({_id:vehicle._id,vehicleNo:vehicle.vehicleNumber||String(vehicle._id).slice(-6),expiring});
    }
    return res.json(result);
  } catch(error) {
    return res.status(500).json({message:'Unable to retrieve expiring vehicle documents'});
  }
});
r.put('/:id',authorize('Admin'),async (req,res)=>{
  if(!mongoose.isValidObjectId(req.params.id))return res.status(400).json({message:'Invalid vehicle identifier'});
  const result=buildDocumentExpiryUpdate(req.body);
  if(result.error)return res.status(400).json({message:result.error});
  try {
    const vehicle=await Vehicle.findByIdAndUpdate(req.params.id,result.update,{new:true,runValidators:true});
    if(!vehicle)return res.status(404).json({message:'Vehicle not found'});
    return res.json(vehicle);
  } catch(error) {
    return res.status(400).json({message:'Invalid vehicle document expiry update'});
  }
});
module.exports = r;
