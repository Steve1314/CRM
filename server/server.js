require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');

const authRoutes = require('./routes/authRoutes');
const leadRoutes = require('./routes/leadRoutes');
const qcRoutes = require('./routes/qcRoutes');
const installationRoutes = require('./routes/installationRoutes');
const followUpRoutes = require('./routes/followUpRoutes');
const userRoutes = require('./routes/userRoutes');
const proposalRoutes = require('./routes/proposalRoutes');
const confirmationRoutes = require('./routes/confirmationRoutes');
const emailRoutes = require('./routes/emailRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const qcAnalyticsRoutes = require('./routes/qcAnalyticsRoutes');
const reminderRoutes = require('./routes/reminderRoutes');
const { startReminderScheduler } = require('./services/reminderService');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE']
  }
});

app.set('io', io); // Ensure io is accessible in controllers via req.app.get('io')

app.use(cors());
app.use(express.json());
app.use('/uploads', require('express').static('uploads'));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/leads', leadRoutes);
app.use('/api/qc', qcRoutes);
app.use('/api/install', installationRoutes);
app.use('/api/followups', followUpRoutes);
app.use('/api/users', userRoutes);
app.use('/api/proposals', proposalRoutes);
app.use('/api/confirmations', confirmationRoutes);
app.use('/api/email', emailRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/qc-analytics', qcAnalyticsRoutes);
app.use('/api/uploads', require('./routes/uploadRoutes'));
app.use('/api/reminders', reminderRoutes);

// Socket.io connection
require('./socket/socket')(io);

// MongoDB connection
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('Could not connect to MongoDB', err));

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  startReminderScheduler(io);
});
