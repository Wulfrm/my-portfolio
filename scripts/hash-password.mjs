import crypto from 'node:crypto';

const password = process.argv[2];
if (!password || password.length < 8) {
  console.error('Usage: node scripts/hash-password.mjs "<your-password-at-least-8-chars>"');
  process.exit(1);
}

const salt = crypto.randomBytes(16).toString('hex');
const derived = crypto.scryptSync(password, salt, 64).toString('hex');
const sessionSecret = crypto.randomBytes(32).toString('hex');

console.log('\nAdd these as Secret environment variables in Vercel (Settings -> Environment Variables):\n');
console.log(`ADMIN_USERNAME=oscar`);
console.log(`ADMIN_PASSWORD_HASH=scrypt:${salt}:${derived}`);
console.log(`SESSION_SECRET=${sessionSecret}\n`);
