const jwt = require('jsonwebtoken');
const { verifyAccessToken } = require('../utils/accessToken');

describe('access token algorithm policy', () => {
  const secret = 'test-secret-with-sufficient-entropy-for-tests';

  test('accepts application HS256 access tokens', () => {
    const token = jwt.sign({ id: 'user-1' }, secret, { algorithm: 'HS256', expiresIn: '1m' });
    expect(verifyAccessToken(token, secret).id).toBe('user-1');
  });

  test.each(['HS384', 'HS512'])('rejects tokens signed with %s', (algorithm) => {
    const token = jwt.sign({ id: 'user-1' }, secret, { algorithm, expiresIn: '1m' });
    expect(() => verifyAccessToken(token, secret)).toThrow(/invalid algorithm/i);
  });
});
