// Single source of truth for the JWT secret.
// If JWT_SECRET is not set we fall back to a clearly-warned DEV secret instead
// of letting jwt.sign() throw "secretOrPrivateKey must have a value" at
// request time (which turned every register/login into a 500).
let warned = false;

const getJwtSecret = () => {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (!warned) {
    warned = true;
    console.warn(
      '⚠  JWT_SECRET is not set — using a built-in DEV fallback secret. ' +
        'Tokens can be forged with it, so set JWT_SECRET in server/.env before deploying.'
    );
  }
  return 'hirehub-dev-fallback-secret-do-not-use-in-production';
};

module.exports = getJwtSecret;
