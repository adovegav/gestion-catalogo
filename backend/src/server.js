const config = require('./config/env');
const { initDatabase } = require('./database/db');
const app = require('./app');

async function startServer() {
  try {
    await initDatabase();
    app.listen(config.port, () => {
      console.log(`API REST escuchando en http://localhost:${config.port}`);
      console.log(`CORS habilitado para: ${config.corsOrigin}`);
    });
  } catch (error) {
    console.error('No se pudo iniciar el servidor:', error);
    process.exit(1);
  }
}

startServer();
