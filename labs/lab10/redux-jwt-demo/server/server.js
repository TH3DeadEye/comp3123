import { createApp } from './app.js';

const PORT = Number(process.env.PORT) || 4000;
const SECRET = process.env.JWT_SECRET || 'demo-secret-do-not-use-in-production';
// Short on purpose so the expiry behaviour is easy to see in the UI.
const TTL_SECONDS = Number(process.env.TOKEN_TTL_SECONDS) || 60;

createApp({ secret: SECRET, ttlSeconds: TTL_SECONDS }).listen(PORT, () => {
  console.log(`API listening on http://localhost:${PORT} (tokens live ${TTL_SECONDS}s)`);
});
