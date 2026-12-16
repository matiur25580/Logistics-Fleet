function buildBillingUpdateFilter(bookingId, current, update) {
  const clauses = [{ _id: bookingId }];
  for (const field of Object.keys(update)) {
    const value = current[field];
    if (value === 0 || value === 'Unpaid') {
      clauses.push({ $or: [
        { [field]: value },
        { [field]: { $exists: false } },
        { [field]: null },
      ] });
    } else {
      clauses.push({ [field]: value });
    }
  }
  return { $and: clauses };
}

module.exports = { buildBillingUpdateFilter };
