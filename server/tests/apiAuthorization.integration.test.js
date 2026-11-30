jest.mock('jsonwebtoken', () => ({ verify: jest.fn() }));
jest.mock('../models/User', () => ({ findById: jest.fn() }));

const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { server, io } = require('../server');

let baseUrl;
beforeAll((done) => {
  server.listen(0, () => {
    baseUrl = 'http://127.0.0.1:' + server.address().port;
    done();
  });
});
afterAll((done) => { io.close(() => done()); });

function setAuthenticatedDatabaseUser(user) {
  jwt.verify.mockReturnValue({ id: 'user-1', role: 'Admin' });
  User.findById.mockReturnValue({ select: jest.fn().mockResolvedValue(user) });
}

describe('logistics API authorization integration', () => {
  beforeEach(() => { process.env.JWT_SECRET = 'test-secret'; });
  afterEach(() => { jest.clearAllMocks(); delete process.env.JWT_SECRET; });

  test('rejects anonymous access to fleet business APIs', async () => {
    const response = await fetch(baseUrl + '/api/fleet/all');
    expect(response.status).toBe(401);
  });

  test('rejects role spoofing when JWT claims Admin but database role is Client', async () => {
    setAuthenticatedDatabaseUser({ _id: 'user-1', email: 'client@example.test', role: 'Client' });
    const response = await fetch(baseUrl + '/api/fleet/add', {
      method: 'POST',
      headers: { Authorization: 'Bearer test-token', 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'Admin', vehicleNumber: 'SPOOF-1' }),
    });
    expect(response.status).toBe(403);
    expect(jwt.verify).toHaveBeenCalledWith('test-token', 'test-secret', { algorithms: ['HS256'] });
  });

  test('rejects cross-role audit deletion even when request attempts role elevation', async () => {
    setAuthenticatedDatabaseUser({ _id: 'user-1', email: 'manager@example.test', role: 'FleetManager' });
    const response = await fetch(baseUrl + '/api/audit/clear?role=Admin', {
      method: 'DELETE',
      headers: { Authorization: 'Bearer test-token', 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'Admin' }),
    });
    expect(response.status).toBe(403);
  });
});
