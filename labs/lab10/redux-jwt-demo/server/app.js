import express from 'express';
import jwt from 'jsonwebtoken';

// Demo users only. A real app would keep salted password hashes in a database.
const USERS = [
  { id: 1, username: 'alice', password: 'alice123', role: 'admin' },
  { id: 2, username: 'bob', password: 'bob123', role: 'user' },
];

export function createApp({ secret, ttlSeconds }) {
  const app = express();
  app.use(express.json());

  // Reads "Authorization: Bearer <token>", verifies the signature and expiry,
  // and puts the decoded claims on req.auth for the route handlers.
  function requireAuth(req, res, next) {
    const [scheme, token] = (req.get('Authorization') || '').split(' ');
    if (scheme !== 'Bearer' || !token) {
      return res.status(401).json({
        error: 'missing_token',
        message: 'No Bearer token in the Authorization header.',
      });
    }
    try {
      // Pinning the algorithm stops "alg: none" and algorithm-swap tricks.
      req.auth = jwt.verify(token, secret, { algorithms: ['HS256'] });
      return next();
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({
          error: 'token_expired',
          message: 'The token has expired. Log in again.',
        });
      }
      return res.status(401).json({ error: 'invalid_token', message: err.message });
    }
  }

  function requireRole(role) {
    return (req, res, next) => {
      if (req.auth.role !== role) {
        return res.status(403).json({
          error: 'forbidden',
          message: `This route needs the "${role}" role, but the token says "${req.auth.role}".`,
        });
      }
      return next();
    };
  }

  app.post('/api/login', (req, res) => {
    const { username, password } = req.body ?? {};
    const user = USERS.find((u) => u.username === username && u.password === password);
    if (!user) {
      return res.status(401).json({
        error: 'invalid_credentials',
        message: 'Wrong username or password.',
      });
    }
    // The claims travel inside the token, so later requests need no session lookup.
    const token = jwt.sign(
      { sub: String(user.id), username: user.username, role: user.role },
      secret,
      { algorithm: 'HS256', expiresIn: ttlSeconds },
    );
    return res.json({ token });
  });

  app.get('/api/me', requireAuth, (req, res) => {
    const { sub, username, role, iat, exp } = req.auth;
    res.json({ user: { id: sub, username, role }, issuedAt: iat, expiresAt: exp });
  });

  app.get('/api/admin', requireAuth, requireRole('admin'), (req, res) => {
    res.json({ message: `Welcome to the admin area, ${req.auth.username}.` });
  });

  return app;
}
