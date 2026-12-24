import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';

// The browser is on a full-page redirect here, so errors go back to the app instead of raw JSON
@Catch()
@Injectable()
export class OAuthRedirectFilter implements ExceptionFilter {
  private readonly logger = new Logger(OAuthRedirectFilter.name);

  constructor(private readonly config: ConfigService) {}

  catch(exception: unknown, host: ArgumentsHost) {
    this.logger.warn(`Google sign-in failed: ${String(exception)}`);
    const res = host.switchToHttp().getResponse<Response>();
    res.redirect(
      `${this.config.getOrThrow<string>('FRONTEND_URL')}/?authError=1`,
    );
  }
}
