const jwt = require('jsonwebtoken');

// All application access tokens are issued with HS256; reject alternate JWT algorithms.
function verifyAccessToken(token, secret) {
  return jwt.verify(token, secret, { algorithms: ['HS256'] });
}

module.exports = { verifyAccessToken };
