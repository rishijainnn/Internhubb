const app = require('./app');
const { testDBConnection } = require('./config/db');

const PORT = process.env.PORT || 3000;

async function startServer(port) {
  const server = app.listen(port, async () => {
    console.log(`\n🚀 InternTrack server running at http://localhost:${port}\n`);
    await testDBConnection();
  });

  server.on('error', err => {
    if (err.code === 'EADDRINUSE') {
      const nextPort = port + 1;
      console.warn(`Port ${port} is busy, trying ${nextPort}...`);
      startServer(nextPort);
      return;
    }

    console.error('Server startup error:', err.message);
    process.exit(1);
  });
}

startServer(Number(PORT));
