const { randomUUID } = require('crypto');

function createInvoiceNumber(now = Date.now, uuid = randomUUID) {
  const timestamp = Number(now());
  if (!Number.isSafeInteger(timestamp) || timestamp < 0) {
    throw new TypeError('Invoice timestamp must be a non-negative safe integer');
  }
  const uniqueSuffix = String(uuid()).replace(/-/g, '').slice(0, 12).toUpperCase();
  if (!/^[A-F0-9]{12}$/.test(uniqueSuffix)) {
    throw new TypeError('Invoice identifier source returned an invalid value');
  }
  return `INV-${timestamp}-${uniqueSuffix}`;
}

module.exports = { createInvoiceNumber };
