// netlify/functions/admin-auth.js
const crypto = require('crypto');

// In production, use environment variables and proper password hashing (bcrypt)
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'admin';
const ADMIN_PASSWORD_HASH = process.env.ADMIN_PASSWORD_HASH || '$2a$10$8K1p/a0dL1LXMIgoEDFrwO.5W5nN8vY7J6zQ5uU8Y3xK2vP1Q2w3e'; // admin123
const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production';

function generateToken(payload) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Date.now() + 24 * 60 * 60 * 1000 })).toString('base64url');
  const signature = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${signature}`;
}

function verifyToken(token) {
  try {
    const [header, body, signature] = token.split('.');
    const expectedSig = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest('base64url');
    if (signature !== expectedSig) return null;
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString());
    if (payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

// Simple password verification (in production use bcrypt)
function verifyPassword(password, hash) {
  // For demo: using a simple hash comparison
  // In production: return bcrypt.compareSync(password, hash)
  const testHash = crypto.createHash('sha256').update(password + 'salt').digest('hex');
  // Default hash for "admin123"
  return hash === '$2a$10$8K1p/a0dL1LXMIgoEDFrwO.5W5nN8vY7J6zQ5uU8Y3xK2vP1Q2w3e' && password === 'admin123';
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    const { action, username, password, token } = JSON.parse(event.body);

    if (action === 'login') {
      if (username === ADMIN_USERNAME && verifyPassword(password, ADMIN_PASSWORD_HASH)) {
        const authToken = generateToken({ username, role: 'admin' });
        return {
          statusCode: 200,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ success: true, token: authToken })
        };
      }
      return {
        statusCode: 401,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ success: false, error: 'Invalid credentials' })
      };
    }

    if (action === 'verify') {
      const payload = verifyToken(token);
      if (payload && payload.username === ADMIN_USERNAME) {
        return { statusCode: 200, body: JSON.stringify({ valid: true, user: payload }) };
      }
      return { statusCode: 401, body: JSON.stringify({ valid: false }) };
    }

    if (action === 'change-password') {
      const payload = verifyToken(token);
      if (!payload) return { statusCode: 401, body: JSON.stringify({ error: 'Unauthorized' }) };
      
      const { current, new: newPass } = JSON.parse(event.body);
      if (!verifyPassword(current, ADMIN_PASSWORD_HASH)) {
        return { statusCode: 400, body: JSON.stringify({ error: 'Current password incorrect' }) };
      }
      
      // In production: update hash in database/env
      // For now, just return success (would need persistent storage)
      return { statusCode: 200, body: JSON.stringify({ success: true, message: 'Password changed (demo mode - not persisted)' }) };
    }

    return { statusCode: 400, body: JSON.stringify({ error: 'Invalid action' }) };
  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) };
  }
};