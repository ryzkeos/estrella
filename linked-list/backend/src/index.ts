import { config } from './config.js';
import { close_database } from './database.js';
import { create_server } from './server.js';

const server = create_server();

server.listen(config.port, config.host, () => {
  console.log(`frostline deck api listening on ${config.host}:${config.port}`);
});

function shutdown(): void {
  server.close(() => {
    close_database();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
