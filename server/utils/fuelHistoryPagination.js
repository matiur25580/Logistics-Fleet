function parseFuelHistoryPagination(query = {}) {
  const parse = (value, fallback, maximum) => {
    if (value === undefined) return fallback;
    if (typeof value !== 'string' || !/^\\d+$/.test(value)) return null;
    const parsed = Number(value);
    if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > maximum) return null;
    return parsed;
  };

  const page = parse(query.page, 1, 1000000);
  const limit = parse(query.limit, 25, 100);
  if (page === null || limit === null) return null;
  return { page, limit, skip: (page - 1) * limit };
}

module.exports = { parseFuelHistoryPagination };
