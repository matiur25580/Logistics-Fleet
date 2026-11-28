const dns = require('dns');
try { dns.setDefaultResultOrder('ipv4first'); } catch (error) {}
require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const http = require('http');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('./models/User');
const Vehicle = require('./models/Vehicle');
const auditNotify = require('./utils/auditNotify');
const { authenticate } = require('./middleware/auth');
const { canViewFleetLocation } = require('./utils/fleetLocationPolicy');
const { isStrongPassword } = require('./utils/passwordPolicy');
const { createOriginValidator, parseAllowedOrigins } = require('./utils/corsPolicy');

const app = express();
const server = http.createServer(app);
const allowedOrigins = parseAllowedOrigins(process.env.CORS_ORIGINS);
const originValidator = createOriginValidator(allowedOrigins);
const io = new Server(server, {
  cors: {
    origin: originValidator,
    methods: ['GET', 'POST'],
  },
});

app.use(cors({
  origin: originValidator,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json({ limit: '1mb' }));
app.use((req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    for (const key of ['driver', 'vehicle', 'bookingId', 'warehouse']) {
      if (req.body[key] === '') req.body[key] = null;
    }
  }
  next();
});
app.use(helmet({ contentSecurityPolicy: false }));
app.set('trust proxy', 1);

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { msg: 'Too many attempts. Try again in 15 minutes.' },
});
const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { msg: 'Too many OTP requests. Try again in 15 minutes.' },
});

function strongPassword(req, res, next) {
  const path = req.path || '';
  if (/register|reset|signup|change|forgot/i.test(path)) {
    const body = req.body || {};
    const password = body.password !== undefined ? body.password : body.newPassword;
    if (password !== undefined && !isStrongPassword(password)) {
      return res.status(400).json({ msg: 'Password must be 8+ characters with UPPER, lower and number' });
    }
  }
  return next();
}

app.use(auditNotify);
app.use('/api/auth/send-otp', otpLimiter);
app.use('/api/auth/forgot-password', otpLimiter);
app.use('/api/auth/reset-password', otpLimiter);
app.use('/api/auth', authLimiter, strongPassword, require('./routes/auth'));
app.use('/api/fleet', authenticate, require('./routes/fleet'));
app.use('/api/trip', authenticate, require('./routes/trip'));
app.use('/api/warehouse', authenticate, require('./routes/warehouse'));
app.use('/api/booking', authenticate, require('./routes/booking'));
app.use('/api/audit', authenticate, require('./routes/audit'));
app.use('/api/notifications', authenticate, require('./routes/notification'));
app.use('/api/maintenance', authenticate, require('./routes/maintenance'));
app.use('/api/documents', authenticate, require('./routes/documents'));
app.use('/api/forecast', authenticate, require('./routes/forecast'));
app.get('/api/health', (req, res) => res.json({ status: 'Logistics API running' }));

io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth && socket.handshake.auth.token;
    if (!token || !process.env.JWT_SECRET) return next(new Error('Authentication required'));
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (!payload || !payload.id) return next(new Error('Invalid session'));
    const user = await User.findById(payload.id).select('_id role');
    if (!user) return next(new Error('Invalid session'));
    socket.user = user;
    return next();
  } catch (error) {
    return next(new Error('Invalid or expired token'));
  }
});

io.on('connection', (socket) => {
  if (canViewFleetLocation(socket.user.role)) socket.join('fleet-operations');

  socket.on('update-location', async (data) => {
    try {
      if (socket.user.role !== 'Driver' || !data ||
          !Number.isFinite(Number(data.lat)) || !Number.isFinite(Number(data.lng))) return;
      const lat = Number(data.lat);
      const lng = Number(data.lng);
      if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return;

      const vehicle = await Vehicle.findOne({ driver: socket.user._id });
      if (!vehicle) return;
      vehicle.lastLocation = { lat, lng };
      await vehicle.save();
      io.to('fleet-operations').emit('fleet-location', {
        vehicleId: String(vehicle._id),
        vehicleNumber: vehicle.vehicleNumber,
        lat,
        lng,
        driverId: String(socket.user._id),
      });
    } catch (error) {
      socket.emit('location-error', { message: 'Unable to update location' });
    }
  });
});

const PORT = process.env.PORT || 5000;
async function startServer({ connect = mongoose.connect, listen = server.listen.bind(server) } = {}) {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI must be configured before the API can start');
  await connect(process.env.MONGO_URI);
  console.log('MongoDB connected');
  return listen(PORT, () => console.log('Server on ' + PORT));
}

if (require.main === module) {
  startServer().catch((error) => {
    console.error('Startup aborted: MongoDB connection is required.', error.message);
    process.exitCode = 1;
  });
}

module.exports = { app, server, io, startServer, allowedOrigins };
