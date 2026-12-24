import {
  type ExecutionContext,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class GoogleAuthGuard extends AuthGuard('google') {
  constructor(private readonly config: ConfigService) {
    super();
  }

  canActivate(ctx: ExecutionContext) {
    if (!this.config.get('GOOGLE_CLIENT_ID')) {
      throw new ServiceUnavailableException('GOOGLE_CLIENT_ID is not set');
    }
    return super.canActivate(ctx);
  }
}
