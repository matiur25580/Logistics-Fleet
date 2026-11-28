const DEFAULT_ALLOWED_ORIGINS = ['http://localhost:5173'];

function parseAllowedOrigins(value) {
  const entries = typeof value === 'string' && value.trim()
    ? value.split(',').map((item) => item.trim()).filter(Boolean)
    : DEFAULT_ALLOWED_ORIGINS;
  const origins = new Set();
  for (const entry of entries) {
    let parsed;
    try {
      parsed = new URL(entry);
    } catch (error) {
      throw new Error('CORS_ORIGINS must contain valid absolute origins');
    }
    if (!['http:', 'https:'].includes(parsed.protocol) || parsed.origin !== entry.replace(/\/$/, '')) {
      throw new Error('CORS_ORIGINS entries must be exact HTTP(S) origins without paths');
    }
    origins.add(parsed.origin);
  }
  return origins;
}

function createOriginValidator(allowedOrigins) {
  return (origin, callback) => {
    // Requests without an Origin header are non-browser clients and remain subject to auth.
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    return callback(new Error('Origin not allowed by CORS'));
  };
}

module.exports = { DEFAULT_ALLOWED_ORIGINS, parseAllowedOrigins, createOriginValidator };
