const express=require('express');
const mongoose=require('mongoose');const PDFDocument=require('pdfkit');
const {createInvoiceNumber}=require('../utils/invoiceNumber');const Booking=require('../models/Booking');const r=express.Router();
const {authorize}=require('../middleware/auth');
const Trip=require('../models/Trip');
const {sendMail}=require('../utils/mailer');
const {normalizeBookingInput,isBookingStatus,isPaymentStatus,parseNonNegativeAmount,escapeHtml,buildBookingStatusEmail}=require('../utils/bookingValidation');
const {canTransitionBookingStatus,buildBookingStatusUpdateFilter}=require('../utils/bookingStatusPolicy');
const {buildBookingInvoiceDetails}=require('../utils/bookingInvoice');
r.post('/create',authorize('Client','Admin','FleetManager'),async(req,res)=>{try{
  const input=normalizeBookingInput(req.body);
  if(!input)return res.status(400).json({message:'Provide a valid client name, email, origin, and destination.'});
  if(req.user.role==='Client'){
    input.email=req.user.email;
    input.clientName=req.user.fullName;
  }
  const invoiceNo=createInvoiceNumber();
  const b=await Booking.create({...input,invoiceNo});
  if(input.email){sendMail(input.email,'Booking Received - '+b.invoiceNo,
      '<h2>FleetCommand</h2><p>Hi '+escapeHtml(b.clientName||'Customer')+',</p><p>Your shipment booking has been received.</p><p><b>Invoice:</b> '+b.invoiceNo+'<br><b>Route:</b> '+escapeHtml(b.from)+' to '+escapeHtml(b.to)+'<br><b>Goods:</b> '+escapeHtml(b.goods||'-')+' | <b>Weight:</b> '+escapeHtml(b.weight||'-')+'</p><p>You will be notified on delivery.</p>').catch(function(){});}
  res.json({message:'Booking created successfully',success:true,b});
}catch(e){res.status(500).json({message:e.message});}});
r.get('/all/paginated',authorize('Admin','FleetManager','Accountant','Client'),async(req,res)=>{try{
  const {buildBookingPagination}=require('../utils/bookingPagination');
  const pagination=buildBookingPagination(req.query);
  if(!pagination)return res.status(400).json({message:'Page must be a positive safe integer and limit must be between 1 and 100'});
  const filter=req.user.role==='Client'?{email:req.user.email}:{};
  const [items,totalItems]=await Promise.all([
    Booking.find(filter).sort({createdAt:-1,_id:-1}).skip(pagination.skip).limit(pagination.limit),
    Booking.countDocuments(filter)
  ]);
  const totalPages=Math.ceil(totalItems/pagination.limit);
  return res.json({items,pagination:{page:pagination.page,limit:pagination.limit,totalItems,totalPages,hasPreviousPage:pagination.page>1,hasNextPage:pagination.page<totalPages}});
}catch(e){return res.status(500).json({message:'Unable to retrieve booking history'});}});
r.get('/all',authorize('Admin','FleetManager','Accountant','Client'),async(req,res)=>{const filter=req.user.role==='Client'?{email:req.user.email}:{};res.json(await Booking.find(filter).sort({createdAt:-1}));});
r.get('/invoice/:id',authorize('Admin','FleetManager','Accountant','Client'),async(req,res)=>{
  try {
    if(!mongoose.isValidObjectId(req.params.id))return res.status(400).json({message:'Invalid booking identifier'});
    const booking=await Booking.findById(req.params.id);
    if(!booking)return res.status(404).json({message:'Booking not found'});
    if(req.user.role==='Client'&&booking.email!==req.user.email)return res.status(403).json({message:'You can only access your own invoices'});
    const invoice=buildBookingInvoiceDetails(booking);
    const doc=new PDFDocument();
    res.setHeader('Content-Type','application/pdf');
    const safeInvoiceFileName=invoice.invoiceNo.replace(/[^A-Za-z0-9_-]/g,'')||'INVOICE';
    res.setHeader('Content-Disposition',`attachment; filename=${safeInvoiceFileName}.pdf`);
    doc.on('error',()=>{if(!res.headersSent)res.status(500).end();else res.destroy();});
    doc.pipe(res);
    doc.fontSize(20).text('Logistics Invoice',100,100);
    doc.fontSize(12).text(`Invoice No: ${invoice.invoiceNo}`,100,140);
    doc.text(`Invoice Date: ${invoice.invoiceDate}`,100,160);
    doc.text(`Client: ${invoice.clientName}`,100,180);
    doc.text(`From: ${invoice.from} To: ${invoice.to}`,100,200);
    doc.text(`Goods: ${invoice.goods} Weight: ${invoice.weight}`,100,220);
    doc.text(`Booking Status: ${invoice.bookingStatus}`,100,240);
    doc.text(`Invoice Amount: ${invoice.amount}`,100,260);
    doc.text(`Payment Status: ${invoice.paymentStatus}`,100,280);
    doc.end();
  } catch(error) {
    return res.status(500).json({message:'Unable to generate invoice'});
  }
});
r.put('/status/:id',authorize('Admin','FleetManager','Driver'),async(req,res)=>{try{
    if(!mongoose.isValidObjectId(req.params.id))return res.status(400).json({message:'Invalid booking identifier'});
    if(!isBookingStatus(req.body?.status))return res.status(400).json({message:'Invalid booking status'});
    if(req.user.role==='Driver'){
      if(req.body.status!=='Delivered')return res.status(403).json({message:'Drivers may only mark assigned shipments as delivered'});
      const assigned=await Trip.findOne({bookingId:req.params.id,driver:req.user._id,status:'Delivered'});
      if(!assigned)return res.status(403).json({message:'Shipment is not assigned to you or trip is not delivered'});
    }

    const current=await Booking.findById(req.params.id);
    if(!current)return res.status(404).json({message:'Booking not found'});
    const currentStatus=current.status||'Pending';
    if(!canTransitionBookingStatus(currentStatus,req.body.status)){
      return res.status(409).json({message:'Booking status transition from '+currentStatus+' to '+req.body.status+' is not allowed'});
    }

    const b=await Booking.findOneAndUpdate(
      buildBookingStatusUpdateFilter(current._id,currentStatus),
      {$set:{status:req.body.status}},
      {new:true,runValidators:true}
    );
    if(!b)return res.status(409).json({message:'Booking was changed by another request. Refresh and retry.'});
    if(b.email){
      const notification=buildBookingStatusEmail(req.body.status,b);
      if(notification)sendMail(b.email,notification.subject,notification.html).catch(function(){});
    }
    return res.json({message:'Booking status updated successfully',success:true,booking:b});
  }catch(e){return res.status(500).json({message:'Unable to update booking status'});}});
r.put('/billing/:id',authorize('Admin','Accountant'),async(req,res)=>{try{
  if(!mongoose.isValidObjectId(req.params.id))return res.status(400).json({message:'Invalid booking identifier'});
  if(!req.body||typeof req.body!=='object'||Array.isArray(req.body))return res.status(400).json({message:'Provide a valid billing update'});
  const allowed=new Set(['amount','paymentStatus']);
  if(Object.keys(req.body).some(key=>!allowed.has(key)))return res.status(400).json({message:'Billing update contains unsupported fields'});
  const update={};
  if(Object.prototype.hasOwnProperty.call(req.body,'amount')){
    const amount=parseNonNegativeAmount(req.body.amount);
    if(amount===null)return res.status(400).json({message:'Amount must be a non-negative finite number'});
    update.amount=amount;
  }
  if(Object.prototype.hasOwnProperty.call(req.body,'paymentStatus')){
    if(!isPaymentStatus(req.body.paymentStatus))return res.status(400).json({message:'Invalid payment status'});
    update.paymentStatus=req.body.paymentStatus;
  }
  if(!Object.keys(update).length)return res.status(400).json({message:'Provide an amount or payment status to update'});
  const current=await Booking.findById(req.params.id);
  if(!current)return res.status(404).json({message:'Booking not found'});
  const {buildBillingUpdateFilter}=require('../utils/bookingBillingPolicy');
  const filter=buildBillingUpdateFilter(current._id,current,update);
  const booking=await Booking.findOneAndUpdate(filter,{$set:update},{new:true,runValidators:true});
  if(!booking)return res.status(409).json({message:'Billing information changed by another request. Refresh and retry.'});
  return res.json({message:'Billing updated',success:true,booking});
}catch(e){return res.status(500).json({message:'Unable to update billing information'});}});
module.exports=r;
