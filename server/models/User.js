const mongoose = require('mongoose');
const userSchema = new mongoose.Schema({
  fullName:{type:String,required:true},
  email:{type:String,required:true},
  password:{type:String,required:true},
  role:{type:String,enum:['Admin','FleetManager','WarehouseManager','Driver','Client','Accountant'],required:true},
  contactNumber:String,
  dob:String,
  uniqueId:{type:String,unique:true},
  tripScheduleVersion:{type:Number,default:0,min:0}
},{timestamps:true});
userSchema.index({email:1,role:1},{unique:true});
module.exports = mongoose.model('User',userSchema);
