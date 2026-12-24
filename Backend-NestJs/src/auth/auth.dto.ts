import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { normalizeEmail, trim } from '../common/transforms.js';
import { PASSWORD_MESSAGE, PASSWORD_PATTERN } from './password.js';

export class EmailDto {
  @Transform(normalizeEmail)
  @IsEmail({}, { message: 'Enter a valid email address' })
  email: string;
}

export class RegisterDto extends EmailDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  name: string;

  @Matches(PASSWORD_PATTERN, { message: PASSWORD_MESSAGE })
  password: string;
}

export class LoginDto extends EmailDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  password: string;
}

export class VerifyEmailDto extends EmailDto {
  @Transform(trim)
  @Matches(/^\d{6}$/, { message: 'Enter the 6-digit code' })
  code: string;

  @Matches(PASSWORD_PATTERN, { message: PASSWORD_MESSAGE })
  password: string;
}

export class ResetPasswordDto extends VerifyEmailDto {}

export class ChangePasswordDto {
  // Absent when a Google-only account sets its first password
  @IsOptional()
  @IsString()
  @MaxLength(128)
  currentPassword?: string;

  @Matches(PASSWORD_PATTERN, { message: PASSWORD_MESSAGE })
  newPassword: string;
}
