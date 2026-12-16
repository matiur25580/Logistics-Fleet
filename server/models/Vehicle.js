const mongoose=require('mongoose');
const v=new mongoose.Schema({
  vehicleNumber:{type:String,required:true,unique:true},
  type:{type:String,enum:['Truck','MiniTruck','Van','Container','Refrigerated'],required:true},
  capacity:String, driver:{type:mongoose.Schema.Types.ObjectId,ref:'User'},
  status:{type:String,enum:['Active','Maintenance','OnTrip','Idle'],default:'Idle'},
  lastLocation:{lat:Number,lng:Number},
  tripScheduleVersion:{type:Number,default:0,min:0}
},{timestamps:true});

v.add({ insuranceExpiry: Date, fitnessExpiry: Date, permitExpiry: Date, pollutionExpiry: Date, odometer: {type:Number, default:0}, nextServiceDue: Date });

// Supports the maintenance due query's due-date ordering and stable tie-breaker.
v.index({ nextServiceDue: 1, _id: 1 });
module.exports=mongoose.model('Vehicle',v);
