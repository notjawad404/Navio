import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

// Runs next to the global per-IP guard, so guesses spread over many IPs are still limited
@Injectable()
export class EmailThrottlerGuard extends ThrottlerGuard {
  protected async getTracker(req: Record<string, any>): Promise<string> {
    const email = req.body?.email;
    return typeof email === 'string'
      ? `email:${email.trim().toLowerCase()}`
      : `no-email:${req.ip}`;
  }
}
