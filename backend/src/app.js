const path = require('path');
const fs = require('fs');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const pinoHttp = require('pino-http');
const rateLimit = require('express-rate-limit');
const env = require('./config/env');
const logger = require('./config/logger');
const authRoutes = require('./routes/auth.routes');
const contractRoutes = require('./routes/contract.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const notFound = require('./middlewares/notFound.middleware');
const errorHandler = require('./middlewares/error.middleware');
const swaggerUi = require('swagger-ui-express');
const { loadOpenApi } = require('./docs/swagger');

const app = express();

if (env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

const helmetOptions = {
  contentSecurityPolicy: {
    directives: {
      'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      'font-src': ["'self'", 'https://fonts.gstatic.com', 'data:'],
      'img-src': ["'self'", 'data:'],
    },
  },
};

app.use((req, res, next) => {
  if (req.path === '/api/docs' || req.path.startsWith('/api/docs/')) {
    return helmet({ contentSecurityPolicy: false })(req, res, next);
  }
  return helmet(helmetOptions)(req, res, next);
});
app.use(cors({ origin: env.FRONTEND_ORIGIN }));
app.use(express.json({ limit: '1mb' }));

if (env.NODE_ENV !== 'test') {
  app.use(pinoHttp({ logger, autoLogging: true }));
}

app.get('/api/v1/health', (req, res) => {
  res.json({ success: true, message: 'ok', data: { status: 'up' } });
});

const openApiSpec = loadOpenApi();
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec, {
  customSiteTitle: 'Contract Management API',
  swaggerOptions: { persistAuthorization: true },
}));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests. Try again later.', errors: [] },
  skip: () => env.NODE_ENV === 'test',
});

app.use('/api/v1/auth', authLimiter, authRoutes);
app.use('/api/v1/contracts', contractRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);

const frontendDist = path.join(__dirname, '../../frontend/dist');
if (env.serveFrontend && fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api')) return next();
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
}

app.use(notFound);
app.use(errorHandler);

module.exports = app;
