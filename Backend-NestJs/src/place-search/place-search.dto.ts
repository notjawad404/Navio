import { Transform, Type } from 'class-transformer';
import {
  IsLatitude,
  IsLongitude,
  IsNumber,
  IsOptional,
  IsString,
  Length,
} from 'class-validator';
import { trim } from '../common/transforms.js';

export class PlaceSearchDto {
  @Transform(trim)
  @IsString()
  @Length(2, 200)
  q: string;

  // Results near this point come first
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @IsLatitude()
  lat?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @IsLongitude()
  lng?: number;
}
