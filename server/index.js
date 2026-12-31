const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const logger = require('./utils/logger');
require("dotenv").config({ path: [path.join(__dirname, '../.env.test'), path.join(__dirname, '../.env')] });

const authRoutes = require('./routes/auth');
const FacultyRoutes = require('./routes/faculty');
const studentRoutes = require('./routes/student'); // New student routes
const specialPassRoutes = require('./routes/specialPasses');
const hodSpecialPassRoutes = require('./routes/hodSpecialPasses'); // New HOD Special Passes routes
const hodGatePassRoutes = require('./routes/hodGatePass'); // Corrected HOD Gate Pass routes
const gatepassRoutes = require('./routes/gatepass'); // Import gatepass routes
const auditRoutes = require('./routes/audit'); // New Audit route
const libraryRoutes = require('./routes/libraryRoutes');

const latecomerRoutes = require('./routes/latecomers');
const securityRoutes = require('./routes/Security');
const statsRoutes = require('./routes/stats');
const settingsRoutes = require('./routes/settings');
const { requireAuth } = require('./middleware/auth'); // Import your auth middleware
const { upload, uploadStudents, getAllStudents } = require('./controllers/excelUploadController'); // Import from new controller
const settingsService = require('./services/settingsService');

const app = express();
app.set('trust proxy', 1);

const server = require('http').createServer(app);
const socketManager = require('./socket');
socketManager.init(server);

// Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      "connect-src": ["'self'", "https://gen-c-login.onrender.com", "wss://gen-c-login.onrender.com"],
      // Default directives
      "default-src": ["'self'"],
      "script-src": ["'self'", "'unsafe-inline'"],
      "style-src": ["'self'", "'unsafe-inline'"],
      "img-src": ["'self'", "data:", "https:"],
    },
  },
}));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  skip: (req) => req.path.startsWith('/socket.io'),
});
app.use(limiter);

const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map(o => o.trim())
  : ['http://localhost:5173', 'http://127.0.0.1:5173', 'https://gen-c-group1.vercel.app'];

app.use(cors({
  origin: allowedOrigins,
  credentials: true,
}));
app.use((req, res, next) => {
  req.io = socketManager.getIo();
  req.userSocketMap = socketManager.getUserSocketMap();
  next();
});
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Add debugging middleware
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`);
  next();
});

// API Routes - Grouped and placed before static file serving
app.post('/api/upload', requireAuth, upload.single('file'), uploadStudents);
app.get('/api/students', requireAuth, getAllStudents);
app.use('/api/auth', authRoutes);
app.use('/api/faculty', FacultyRoutes);
app.use('/api/students', studentRoutes); // Register student routes - Changed from /api/student
app.use('/api/special-passes', specialPassRoutes);
app.use('/api/hod/special-passes', hodSpecialPassRoutes); // Register HOD Special Passes routes
app.use('/api/audit', auditRoutes); // Register Audit routes
app.use('/api/gatepass/hod', hodGatePassRoutes); // Register HOD Gate Pass routes
app.use('/api/gatepass', gatepassRoutes);
app.use('/api/latecomers', latecomerRoutes);
app.use('/api/security', securityRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/settings', settingsRoutes); // Register application settings routes
app.use('/api/library', libraryRoutes);
app.use('/api/librarian', require('./routes/librarian')); // Register librarian routes
app.use('/api/qr-gatepass', require('./routes/qrGatePass'));

// Local-only Blob token endpoint; in production Vercel serves api/blob/profile-picture-upload.js
if (process.env.NODE_ENV !== 'production') {
  app.use('/blob', require('./routes/blob'));
}

// Serve static files from the React app
// app.use('/GEN-C_LOGIN', express.static(path.join(__dirname, '..', 'dist'))); // Commented out for development

// For any other requests, serve the index.html of the React app
// app.get(/.*/, (req, res, next) => { // Commented out for development
//   // Check if the request is for an API route. If so, let it fall through
//   // to the 404 handler, otherwise serve the index.html.
//   if (req.originalUrl.startsWith('/api') || req.originalUrl.startsWith('/auth') || req.originalUrl.startsWith('/static/uploads')) { // Added /static/uploads
//     // Let the 404 handler below manage this. 
//     // This is optional but can make the intent clearer.
//     return next();
//   }
//   res.sendFile(path.join(__dirname, '..', 'dist', 'index.html'));
// });

// Error handling middleware - maps any thrown error to a safe, user-friendly payload
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');
app.use(errorHandler);
app.use(notFoundHandler);
const PORT = process.env.PORT || 3001;

async function startServer() {
  try {
    await mongoose.connect(process.env.MONGO_URI || "mongodb://localhost:27017/paperlessCampus", {
      connectTimeoutMS: 5000,
    });
    logger.info("✅ MongoDB connected");
    await settingsService.load();

    server.listen(PORT, () => {
      logger.info(`🚀 Server is running on http://localhost:${PORT}`);
    });
  } catch (err) {
    logger.error("❌ Server startup failed:", err);
    process.exitCode = 1;
  }
}

startServer();

server.timeout = 30000; // Set server timeout to 30 seconds
