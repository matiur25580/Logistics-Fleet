function formatInvoiceDate(value) {
  if (!value) return 'Not available';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not available';
  return date.toLocaleDateString('en-GB', { timeZone: 'UTC' });
}

function buildBookingInvoiceDetails(booking) {
  const amount = Number(booking && booking.amount);
  return {
    invoiceNo: String(booking && booking.invoiceNo || 'INVOICE'),
    invoiceDate: formatInvoiceDate(booking && booking.createdAt),
    clientName: String(booking && booking.clientName || 'Not provided'),
    from: String(booking && booking.from || 'Not provided'),
    to: String(booking && booking.to || 'Not provided'),
    goods: String(booking && booking.goods || 'Not provided'),
    weight: String(booking && booking.weight || 'Not provided'),
    bookingStatus: String(booking && booking.status || 'Pending'),
    amount: Number.isFinite(amount) && amount >= 0 ? amount.toFixed(2) : '0.00',
    paymentStatus: String(booking && booking.paymentStatus || 'Unpaid'),
  };
}

module.exports = { formatInvoiceDate, buildBookingInvoiceDetails };
