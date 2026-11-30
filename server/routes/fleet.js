const express=require('express');
const mongoose=require('mongoose');
const Vehicle=require('../models/Vehicle');
const Trip=require('../models/Trip');
const User=require('../models/User');
const {authorize}=require('../middleware/auth');
const {buildVehicleCreatePayload,canSetVehicleStatus}=require('../utils/vehiclePolicy');
const r=express.Router();

r.post('/add',authorize('Admin','FleetManager'),async(req,res)=>{
  try{
    const payload=buildVehicleCreatePayload(req.body||{});
    if(payload.driver!==undefined){
      if(!mongoose.isValidObjectId(payload.driver))return res.status(400).json({message:'A valid driver account is required'});
      const driver=await User.findOne({_id:payload.driver,role:'Driver'}).select('_id');
      if(!driver)return res.status(400).json({message:'Assigned account must be an active Driver'});
    }
    const v=await Vehicle.create(payload);
    return res.status(201).json({message:'Vehicle added successfully',success:true,v});
  }catch(e){return res.status(400).json({message:'Invalid vehicle details'});}
});

r.get('/all',authorize('Admin','FleetManager','Driver'),async(req,res)=>{
  try{
    const filter=req.user.role==='Driver'?{driver:req.user._id}:{};
    const v=await Vehicle.find(filter).populate('driver','fullName');
    return res.json(v);
  }catch(e){return res.status(500).json({message:'Unable to load vehicles'});}
});

r.put('/status/:id',authorize('Admin','FleetManager'),async(req,res)=>{
  try{
    const hasActiveTrip=Boolean(await Trip.exists({vehicle:req.params.id,status:'OnGoing'}));
    if(!canSetVehicleStatus(req.body?.status,hasActiveTrip))return res.status(409).json({message:'Vehicle status must match its active trip state'});
    const v=await Vehicle.findByIdAndUpdate(req.params.id,{status:req.body.status},{new:true,runValidators:true});
    if(!v)return res.status(404).json({message:'Vehicle not found'});
    return res.json({message:'Status updated successfully',success:true,v});
  }catch(e){return res.status(400).json({message:'Invalid vehicle status update'});}
});

r.delete('/:id',authorize('Admin','FleetManager'),async(req,res)=>{
  try{
    const assignedTrip=await Trip.exists({vehicle:req.params.id,status:{$in:['Scheduled','OnGoing']}});
    if(assignedTrip)return res.status(409).json({message:'Vehicle cannot be deleted while it has a scheduled or ongoing trip'});
    const v=await Vehicle.findByIdAndDelete(req.params.id);
    if(!v)return res.status(404).json({message:'Vehicle not found'});
    return res.json({message:'Vehicle deleted successfully',success:true});
  }catch(e){return res.status(500).json({message:'Unable to delete vehicle'});}
});
module.exports=r;
