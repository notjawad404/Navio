const REQUIRED = ['MONGODB_URI', 'JWT_SECRET', 'FRONTEND_URL'];
const MIN_SECRET_LENGTH = 32;

export function validateEnv(env: Record<string, unknown>) {
  const missing = REQUIRED.filter((key) => !env[key]);
  if (missing.length) {
    throw new Error(
      `Missing environment variables: ${missing.join(', ')}. See .env.example.`,
    );
  }
  if (String(env.JWT_SECRET).length < MIN_SECRET_LENGTH) {
    throw new Error(
      `JWT_SECRET must be at least ${MIN_SECRET_LENGTH} characters`,
    );
  }
  return env;
}
