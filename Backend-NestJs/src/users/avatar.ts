import { BadRequestException } from '@nestjs/common';

export const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

// SVG is left out because it can carry scripts
const AVATAR_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
];

export function assertAvatar(
  file?: Express.Multer.File,
): asserts file is Express.Multer.File {
  if (!file) throw new BadRequestException('No file uploaded');
  if (!AVATAR_TYPES.includes(file.mimetype)) {
    throw new BadRequestException(
      'Photo must be a JPEG, PNG, WebP, GIF or AVIF image',
    );
  }
}
