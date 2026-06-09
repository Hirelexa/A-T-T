require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');
const cors = require('cors');

const User = require('./models/User');
const Trip = require('./models/Trip');

const app = express();

// Apply CORS early so CORS headers are present even when body parsing fails
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const isLocalhostOrigin = (o) => {
        try {
          return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o);
        } catch (e) {
          return false;
        }
      };
      const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || 'http://localhost:5173';
      if (isLocalhostOrigin(origin) || origin === FRONTEND_ORIGIN) return callback(null, true);
      console.warn('Rejected CORS origin:', origin);
      return callback(new Error(`CORS origin not allowed: ${origin}`));
    },
    credentials: true,
  }),
);

// Allow larger payloads (covers base64 images in drafts). Make configurable via env.
const JSON_LIMIT = process.env.JSON_LIMIT || '10mb';
app.use(express.json({ limit: JSON_LIMIT }));
app.use(express.urlencoded({ extended: true, limit: JSON_LIMIT }));
app.use(cookieParser());

const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || 'http://localhost:5173';

// During local development accept any localhost origin on any port
const isLocalhostOrigin = (origin) => {
  if (!origin) return false;
  try {
    return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  } catch (e) {
    return false;
  }
};

const ALLOWED_ORIGINS = [FRONTEND_ORIGIN];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) {
        // Non-browser requests (curl, server-side) have no origin
        return callback(null, true);
      }
      if (isLocalhostOrigin(origin) || ALLOWED_ORIGINS.includes(origin)) return callback(null, true);
      console.warn('Rejected CORS origin:', origin);
      return callback(new Error(`CORS origin not allowed: ${origin}`));
    },
    credentials: true,
  }),
);

const DB = process.env.DATABASE_URL || 'mongodb://127.0.0.1:27017/voyaria';
mongoose
  .connect(DB)
  .then(() => console.log('Connected to MongoDB'))
  .catch((err) => console.error('MongoDB connection error', err));

function signToken(user) {
  return jwt.sign({ id: user._id, email: user.email }, process.env.JWT_SECRET || 'dev-secret', {
    expiresIn: '7d',
  });
}

async function authMiddleware(req, res, next) {
  try {
    const token = req.cookies?.token;
    if (!token) return res.status(401).json({ error: 'Not authenticated' });
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'dev-secret');
    const user = await User.findById(payload.id).select('-password');
    if (!user) return res.status(401).json({ error: 'User not found' });
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

app.post('/api/signup', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });
    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) return res.status(409).json({ error: 'Email already in use' });
    const hash = await bcrypt.hash(password, 10);
    const user = new User({ name: name?.trim() || '', email: email.toLowerCase().trim(), password: hash });
    await user.save();
    const token = signToken(user);
    res.cookie('token', token, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    return res.json({ user: { email: user.email, name: user.name } });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/signin', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) return res.status(400).json({ error: 'Invalid credentials' });
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(400).json({ error: 'Invalid credentials' });
    const token = signToken(user);
    res.cookie('token', token, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    return res.json({ user: { email: user.email, name: user.name } });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/me', authMiddleware, async (req, res) => {
  return res.json({ user: req.user });
});

app.put('/api/me/tags', authMiddleware, async (req, res) => {
  try {
    const { tags } = req.body;
    if (!Array.isArray(tags)) return res.status(400).json({ error: 'Tags must be an array' });
    req.user.tags = tags;
    await req.user.save();
    return res.json({ user: req.user });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to update tags' });
  }
});

app.post('/api/trips', authMiddleware, async (req, res) => {
  try {
    const { basics, packages, days, checkout, status, tags } = req.body || {};
    if (!basics?.title || !basics?.destination) {
      return res.status(400).json({ error: 'Trip title and destination are required' });
    }

    const trip = new Trip({
      owner: req.user._id,
      status: status || 'upcoming',
      tags: tags || [],
      basics,
      packages,
      days,
      checkout,
    });

    await trip.save();
    return res.status(201).json({ trip });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to create trip' });
  }
});

// List trips for the authenticated user
app.get('/api/trips', authMiddleware, async (req, res) => {
  try {
    const { status } = req.query;
    const query = { owner: req.user._id };
    if (status) query.status = status;
    const trips = await Trip.find(query).sort({ createdAt: -1 }).lean();
    return res.json({ trips });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch trips' });
  }
});

// Get a single trip by id (must be owner)
app.get('/api/trips/:id', authMiddleware, async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id).lean();
    if (!trip) return res.status(404).json({ error: 'Trip not found' });
    if (trip.owner.toString() !== req.user._id.toString()) return res.status(403).json({ error: 'Forbidden' });
    return res.json({ trip });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch trip' });
  }
});

// Update a trip (owner only)
app.put('/api/trips/:id', authMiddleware, async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id);
    if (!trip) return res.status(404).json({ error: 'Trip not found' });
    if (trip.owner.toString() !== req.user._id.toString()) return res.status(403).json({ error: 'Forbidden' });

    const { basics, packages, days, checkout, status, tags } = req.body || {};
    if (basics) trip.basics = basics;
    if (packages) trip.packages = packages;
    if (days) trip.days = days;
    if (checkout) trip.checkout = checkout;
    if (status) trip.status = status;
    if (tags) trip.tags = tags;

    await trip.save();
    return res.json({ trip });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to update trip' });
  }
});

// Delete a trip (owner only)
app.delete('/api/trips/:id', authMiddleware, async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id);
    if (!trip) return res.status(404).json({ error: 'Trip not found' });
    if (trip.owner.toString() !== req.user._id.toString()) return res.status(403).json({ error: 'Forbidden' });
    await Trip.deleteOne({ _id: trip._id });
    return res.json({ ok: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to delete trip' });
  }
});

app.post('/api/logout', (req, res) => {
  res.clearCookie('token', { httpOnly: true, sameSite: 'lax' });
  return res.json({ ok: true });
});

const PORT = process.env.PORT || 4000;
// Error handler: return JSON for common body-parser errors (so frontend can parse responses)
app.use((err, req, res, next) => {
  if (!res.headersSent) {
    if (err && (err.type === 'entity.too.large' || err.status === 413)) {
      return res.status(413).json({ error: 'Payload too large' });
    }
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
      return res.status(400).json({ error: 'Invalid JSON' });
    }
  }
  next(err);
});

app.listen(PORT, () => console.log(`Auth server listening on port ${PORT}`));
