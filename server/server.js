require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');

const authRoutes = require('./routes/auth');
const jobRoutes = require('./routes/jobs');
const applicationRoutes = require('./routes/applications');
const userRoutes = require('./routes/users');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ status: 'ok', app: 'HireHub API' }));

app.use('/api/auth', authRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/users', userRoutes);

// 404 for unknown API routes
app.use('/api', (req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

// Central JSON error handler — always JSON, never a stack trace.
// Known client-error shapes are mapped to 4xx so a bad request can
// never surface as a 500:
//   CastError        (malformed ObjectId)        -> 400
//   ValidationError  (schema validation failed)  -> 400
//   code 11000       (duplicate unique key)      -> 409
//   entity.parse.failed (malformed JSON body)    -> 400
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.name === 'CastError') {
    return res.status(400).json({ message: `Invalid value for '${err.path}'` });
  }
  if (err.name === 'ValidationError') {
    return res.status(400).json({ message: err.message });
  }
  if (err.code === 11000) {
    return res.status(409).json({ message: 'A record with this value already exists' });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Malformed JSON in request body' });
  }
  const status = err.status || 500;
  if (status >= 500) {
    console.error(err.stack || err.message);
    return res.status(status).json({ message: 'Server error' });
  }
  return res.status(status).json({ message: err.message || 'Request failed' });
});

const PORT = process.env.PORT || 5000;

if (require.main === module) {
  // Warn at boot (not first request) if JWT_SECRET fell back to the dev secret.
  require('./config/jwtSecret')();
  connectDB()
    .then(() => {
      app.listen(PORT, () => console.log(`HireHub API running on port ${PORT}`));
    })
    .catch((err) => {
      console.error(`Failed to start server: ${err.message}`);
      process.exit(1);
    });
}

module.exports = app;
