jest.mock('jsonwebtoken', () => ({ verify: jest.fn() }));
jest.mock('../models/User', () => ({ findById: jest.fn() }));
jest.mock('../models/Trip', () => ({ findOneAndDelete: jest.fn(), findById: jest.fn() }));

const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Trip = require('../models/Trip');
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


  test('prevents deletion of an ongoing trip', async () => {
    setAuthenticatedDatabaseUser({ _id: 'user-1', email: 'manager@example.test', role: 'Admin' });
    Trip.findOneAndDelete.mockResolvedValue(null);
    Trip.findById.mockReturnValue({ select: jest.fn().mockResolvedValue({ status: 'OnGoing' }) });
    const response = await fetch(baseUrl + '/api/trip/507f1f77bcf86cd799439011', {
      method: 'DELETE',
      headers: { Authorization: 'Bearer test-token' },
    });
    expect(response.status).toBe(409);
    expect(Trip.findOneAndDelete).toHaveBeenCalledWith({
      _id: '507f1f77bcf86cd799439011',
      status: { $in: ['Delivered', 'Cancelled'] },
    });
  });

  test('allows deletion of a terminal trip only', async () => {
    setAuthenticatedDatabaseUser({ _id: 'user-1', email: 'manager@example.test', role: 'Admin' });
    Trip.findOneAndDelete.mockResolvedValue({ _id: '507f1f77bcf86cd799439011', status: 'Delivered' });
    const response = await fetch(baseUrl + '/api/trip/507f1f77bcf86cd799439011', {
      method: 'DELETE',
      headers: { Authorization: 'Bearer test-token' },
    });
    expect(response.status).toBe(200);
  });

  test('rejects malformed trip ids before database access', async () => {
    setAuthenticatedDatabaseUser({ _id: 'user-1', email: 'manager@example.test', role: 'Admin' });
    const response = await fetch(baseUrl + '/api/trip/not-an-id', {
      method: 'DELETE',
      headers: { Authorization: 'Bearer test-token' },
    });
    expect(response.status).toBe(400);
    expect(Trip.findOneAndDelete).not.toHaveBeenCalled();
  });

  test('does not expose the removed audit deletion endpoint to any role', async () => {
    setAuthenticatedDatabaseUser({ _id: 'user-1', email: 'manager@example.test', role: 'FleetManager' });
    const response = await fetch(baseUrl + '/api/audit/clear?role=Admin', {
      method: 'DELETE',
      headers: { Authorization: 'Bearer test-token', 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'Admin' }),
    });
    expect(response.status).toBe(404);
  });
});
