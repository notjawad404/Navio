import { PartialType } from '@nestjs/mapped-types';
import {
  ArrayMaxSize,
  IsArray,
  IsISO8601,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateTripDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  destination: string;

  @IsString()
  @MaxLength(140)
  name: string;

  @IsInt()
  @Min(1)
  @Max(14)
  days: number;

  // null clears it
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsISO8601({ strict: true })
  startDate?: string | null;

  @IsIn(['Budget', 'Moderate', 'Luxury'])
  budget: string;

  @IsIn(['Cultural', 'Adventure', 'Relaxation', 'Romantic', 'Family'])
  travelStyle: string;

  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @MaxLength(40, { each: true })
  interests: string[];

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  status?: string;
}

export class RegenerateDayDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  instructions?: string;
}

export class UpdateTripDto extends PartialType(CreateTripDto) {}
