import type { NestExpressApplication } from '@nestjs/platform-express';
import { getConnectionToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import type { Connection } from 'mongoose';
import { randomUUID } from 'crypto';
import request from 'supertest';
import { vi } from 'vitest';

const TEST_DB_PREFIX = 'navio_e2e_';
const TEST_SERVER =
  process.env.TEST_MONGODB_SERVER ?? 'mongodb://localhost:27017';

export const FRONTEND_URL = 'http://localhost:5173';
export const PASSWORD = 'Travel#2026';
export const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

export async function createTestApp(env: Record<string, string> = {}) {
  Object.assign(process.env, {
    MONGODB_URI: `${TEST_SERVER}/${TEST_DB_PREFIX}${randomUUID().slice(0, 8)}`,
    JWT_SECRET: 'e2e-secret-e2e-secret-e2e-secret-e2e',
    COOKIE_SECURE: 'false',
    TRUST_PROXY: '1',
    FRONTEND_URL,
    GEMINI_API_KEY: 'e2e-key',
    GOOGLE_CLIENT_ID: 'e2e-client',
    GOOGLE_CLIENT_SECRET: 'e2e-client-secret',
    GOOGLE_CALLBACK_URL: `${FRONTEND_URL}/api/auth/google/callback`,
    SMTP_HOST: '',
    ...env,
  });

  const { AppModule } = await import('../src/app.module.js');
  const { configureApp } = await import('../src/configure-app.js');
  const { MailService } = await import('../src/auth/mail.service.js');

  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>({
    logger: false,
  });
  configureApp(app);

  const codes = new Map<string, string>();
  vi.spyOn(app.get(MailService), 'sendCode').mockImplementation(
    async (to, purpose, code) => {
      codes.set(`${purpose}:${to}`, code);
    },
  );
  await app.init();

  const db = app.get<Connection>(getConnectionToken());
  let lastIp = 0;

  return {
    app,
    db,
    codes,
    // A new address per call, so the per-IP limit only matters in the tests about it
    ip: () => `10.0.${lastIp >> 8}.${lastIp++ & 255}`,
    async close() {
      if (!db.name.startsWith(TEST_DB_PREFIX)) {
        throw new Error(`Refusing to drop database: ${db.name}`);
      }
      await db.dropDatabase();
      await app.close();
    },
  };
}

export type TestApp = Awaited<ReturnType<typeof createTestApp>>;

export function post(t: TestApp, path: string, body?: object, ip = t.ip()) {
  return request(t.app.getHttpServer())
    .post(`/api${path}`)
    .set('X-Forwarded-For', ip)
    .send(body);
}

export async function signIn(t: TestApp, email: string, password = PASSWORD) {
  const res = await post(t, '/auth/login', { email, password }).expect(200);
  return res.get('Set-Cookie')![0].split(';')[0];
}

export async function createUser(t: TestApp, email: string) {
  await post(t, '/auth/register', {
    name: 'Test User',
    email,
    password: PASSWORD,
  }).expect(201);
  await post(t, '/auth/verify-email', {
    email,
    code: t.codes.get(`verify:${email}`),
    password: PASSWORD,
  }).expect(204);
  return signIn(t, email);
}
