import { Transform } from 'class-transformer';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { normalizeEmail } from '../common/transforms.js';

export class DeleteAccountDto {
  @IsOptional()
  @IsString()
  @MaxLength(128)
  password?: string;

  // Confirms the delete for Google-only accounts, which have no password
  @IsOptional()
  @Transform(normalizeEmail)
  @IsString()
  @MaxLength(254)
  email?: string;
}
