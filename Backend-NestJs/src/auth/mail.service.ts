import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, type Transporter } from 'nodemailer';
import type { CodePurpose } from './auth-code.schema.js';

const SUBJECTS: Record<CodePurpose, string> = {
  verify: 'Your Navio verification code',
  reset: 'Your Navio password reset code',
};

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transport?: Transporter;

  constructor(private readonly config: ConfigService) {
    const host = config.get<string>('SMTP_HOST');
    if (!host) return;

    const port = Number(config.get('SMTP_PORT') ?? 587);
    this.transport = createTransport({
      host,
      port,
      secure: port === 465,
      auth: {
        user: config.get<string>('SMTP_USER'),
        pass: config.get<string>('SMTP_PASS'),
      },
    });
  }

  async sendCode(to: string, purpose: CodePurpose, code: string) {
    const subject = SUBJECTS[purpose];

    if (!this.transport) {
      if (this.config.get('NODE_ENV') === 'production') {
        throw new Error('SMTP is not configured');
      }
      this.logger.warn(`[dev] ${subject} for ${to}: ${code}`);
      return;
    }

    await this.transport.sendMail({
      from: this.config.getOrThrow<string>('MAIL_FROM'),
      to,
      subject,
      text: `Your Navio code is ${code}. It expires in 15 minutes.\n\nIf you didn't request this, you can ignore this email.`,
    });
  }
}
