const mongoose = require('mongoose');
const FuelLogSchema = new mongoose.Schema({
  vehicle: {type:mongoose.Schema.Types.ObjectId, ref:'Vehicle'},
  vehicleNo: String,
  date: {type:Date, default:Date.now},
  liters: Number,
  cost: Number,
  odometer: Number,
  note: String
}, {timestamps:true});

// Supports the vehicle-scoped fuel history query and its stable newest-first pagination.
FuelLogSchema.index({ vehicle: 1, date: -1, _id: -1 });
module.exports = mongoose.model('FuelLog', FuelLogSchema);
