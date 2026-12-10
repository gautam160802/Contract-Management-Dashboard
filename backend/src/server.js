const app = require('./app');
const env = require('./config/env');
const logger = require('./config/logger');

const server = app.listen(env.PORT, () => {
  logger.info({ port: env.PORT }, 'API listening');
});

module.exports = server;
