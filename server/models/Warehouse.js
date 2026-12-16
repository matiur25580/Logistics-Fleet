const mongoose=require('mongoose');

const warehouseSchema=new mongoose.Schema({
  name:{
    type:String,
    required:true,
    trim:true,
    minlength:1,
    maxlength:120,
  },
  location:{
    type:String,
    trim:true,
    maxlength:240,
  },
  totalCapacity:{
    type:Number,
    required:true,
    min:0.000001,
    validate:{
      validator:Number.isFinite,
      message:'Total capacity must be a finite number.',
    },
  },
  usedCapacity:{
    type:Number,
    default:0,
    min:0,
    validate:[
      {
        validator:Number.isFinite,
        message:'Used capacity must be a finite number.',
      },
      {
        validator:function(value){
          return !Number.isFinite(this.totalCapacity)||value<=this.totalCapacity;
        },
        message:'Used capacity cannot exceed total capacity.',
      },
    ],
  },
  manager:{type:mongoose.Schema.Types.ObjectId,ref:'User'},
},{timestamps:true});

warehouseSchema.index({manager:1,createdAt:-1});

module.exports=mongoose.model('Warehouse',warehouseSchema);
