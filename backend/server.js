require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const { Server } = require('socket.io');
const connectDB = require('./config/db');

const authRoutes = require('./routes/authRoutes');
const clinicRoutes = require('./routes/clinicRoutes');
const queueRoutes = require('./routes/queueRoutes');

const app = express();
const server = http.createServer(app);

// Connect to MongoDB
connectDB();

// Socket.io Real-Time Engine (Replaces SMS alerts with instant WebSocket updates)
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  },
});
app.set('io', io);

io.on('connection', (socket) => {
  socket.on('join_clinic_room', (clinicId) => {
    if (clinicId) socket.join(`clinic_${clinicId}`);
  });

  socket.on('join_ticket_room', (entryId) => {
    if (entryId) socket.join(`ticket_${entryId}`);
  });
});

// Middleware
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json());

// Express Session Authentication Store in MongoDB
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'pulsequeue_dev_secret',
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
      mongoUrl: process.env.MONGO_URI,
      collectionName: 'sessions',
    }),
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 1000 * 60 * 60 * 24, // 24 hours
    },
  })
);

// Standard Express Routes
app.use('/api/auth', authRoutes);
app.use('/api/clinics', clinicRoutes);
app.use('/api/queue', queueRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'PulseQueue API' });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`PulseQueue server running on http://localhost:${PORT}`);
});
