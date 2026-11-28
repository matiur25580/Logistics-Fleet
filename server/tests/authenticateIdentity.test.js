jest.mock('jsonwebtoken', () => ({ verify: jest.fn() }));
jest.mock('../models/User', () => ({ findById: jest.fn() }));

const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { authenticate } = require('../middleware/auth');

describe('database-backed authentication identity', () => {
  afterEach(() => {
    jest.clearAllMocks();
    delete process.env.JWT_SECRET;
  });

  test('rejects requests without a bearer token', async () => {
    const req = { headers: {} };
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    const next = jest.fn();
    await authenticate(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  test('uses the database role rather than a client-controlled JWT role claim', async () => {
    process.env.JWT_SECRET = 'test-secret';
    jwt.verify.mockReturnValue({ id: 'user-1', role: 'Admin' });
    const databaseUser = { _id: 'user-1', email: 'client@example.test', role: 'Client' };
    User.findById.mockReturnValue({ select: jest.fn().mockResolvedValue(databaseUser) });
    const req = { headers: { authorization: 'Bearer valid-token' } };
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    const next = jest.fn();

    await authenticate(req, res, next);

    expect(req.user).toBe(databaseUser);
    expect(req.user.role).toBe('Client');
    expect(next).toHaveBeenCalledTimes(1);
  });
});
