import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';

// A detailed 14-day itinerary outgrows the 100 KB default
const JSON_LIMIT = '1mb';

export function configureApp(app: NestExpressApplication) {
  const config = app.get(ConfigService);

  app.setGlobalPrefix('api');
  app.set('trust proxy', Number(config.get('TRUST_PROXY') ?? 1));
  app.useBodyParser('json', { limit: JSON_LIMIT });
  app.use(cookieParser());
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.enableCors({
    origin: config.getOrThrow<string>('FRONTEND_URL'),
    credentials: true,
  });
  app.enableShutdownHooks();
}
