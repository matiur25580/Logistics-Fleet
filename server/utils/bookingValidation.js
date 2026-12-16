const BOOKING_STATUSES = ['Pending', 'Approved', 'Rejected', 'Confirmed', 'OnGoing', 'Delivered', 'Cancelled'];
const PAYMENT_STATUSES = ['Unpaid', 'Partial', 'Paid'];

function optionalText(value, maxLength) {
  if (value === undefined || value === null || value === '') return '';
  if (typeof value !== 'string') return null;
  const normalized = value.trim();
  return normalized.length <= maxLength ? normalized : null;
}

function normalizeBookingInput(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const clientName = optionalText(input.clientName, 120);
  const email = optionalText(input.email, 254);
  const from = optionalText(input.from, 160);
  const to = optionalText(input.to, 160);
  const goods = optionalText(input.goods, 300);
  const weight = optionalText(input.weight, 80);
  if (!clientName || !from || !to || email === null || goods === null || weight === null) return null;
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return { clientName, email, from, to, goods, weight };
}

function isBookingStatus(value) { return BOOKING_STATUSES.includes(value); }
function isPaymentStatus(value) { return PAYMENT_STATUSES.includes(value); }

function parseNonNegativeAmount(value) {
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  if (typeof value === 'string' && !value.trim()) return null;
  const amount = Number(value);
  return Number.isFinite(amount) && amount >= 0 ? amount : null;
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>\"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '\"': '&quot;', "'": '&#39;'
  })[character]);
}

function buildBookingStatusEmail(status, booking) {
  if (!booking || !['Approved', 'Rejected', 'Delivered'].includes(status)) return null;
  const invoiceNo = escapeHtml(booking.invoiceNo || '');
  const clientName = escapeHtml(booking.clientName || 'Customer');
  const from = escapeHtml(booking.from || '');
  const to = escapeHtml(booking.to || '');
  const subject = status === 'Delivered'
    ? 'Shipment Delivered - ' + (booking.invoiceNo || '')
    : status === 'Approved'
      ? 'Booking Approved - ' + (booking.invoiceNo || '')
      : 'Booking Update - ' + (booking.invoiceNo || '');
  const message = status === 'Delivered'
    ? 'Your shipment <b>' + invoiceNo + '</b> (' + from + ' to ' + to + ') has been <b>delivered</b>.'
    : status === 'Approved'
      ? 'Your booking <b>' + invoiceNo + '</b> (' + from + ' to ' + to + ') has been <b>approved</b>. We will schedule your shipment soon.'
      : 'Your booking <b>' + invoiceNo + '</b> (' + from + ' to ' + to + ') could not be accepted at this time. Please contact support.';
  const closing = status === 'Delivered' ? 'Thank you for choosing FleetCommand.' : '';
  return {
    subject,
    html: '<h2>FleetCommand</h2><p>Hi ' + clientName + ',</p><p>' + message + '</p>' +
      (closing ? '<p>' + closing + '</p>' : ''),
  };
}

module.exports = { normalizeBookingInput, isBookingStatus, isPaymentStatus, parseNonNegativeAmount, escapeHtml, buildBookingStatusEmail };