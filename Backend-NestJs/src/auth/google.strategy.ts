import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import {
  type Profile,
  Strategy,
  type StrategyOptions,
} from 'passport-google-oauth20';
import { UsersService } from '../users/users.service.js';
import { OAuthStateStore } from './oauth-state.store.js';

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor(
    config: ConfigService,
    private readonly users: UsersService,
  ) {
    super({
      // The strategy needs a value; GoogleAuthGuard blocks sign-in until one is configured
      clientID: config.get<string>('GOOGLE_CLIENT_ID') || 'not-configured',
      clientSecret: config.get<string>('GOOGLE_CLIENT_SECRET') ?? '',
      callbackURL: config.get<string>('GOOGLE_CALLBACK_URL'),
      scope: ['email', 'profile'],
      store: new OAuthStateStore(
        config.get('COOKIE_SECURE') === 'true',
      ) as unknown as StrategyOptions['store'],
    });
  }

  async validate(_access: string, _refresh: string, profile: Profile) {
    const { email, email_verified: verified } = profile._json;

    // Linking by email is only safe when Google has verified it
    if (!email || String(verified) !== 'true') {
      throw new UnauthorizedException('Google account email is not verified');
    }

    return this.users.findOrCreateFromGoogle({
      googleId: profile.id,
      email: email.toLowerCase(),
      name: profile.displayName,
      picture: profile.photos?.[0]?.value,
    });
  }
}
