import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsLatitude,
  IsLongitude,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

const TIME = /^\d{1,2}:\d{2}$/;
const MAX_STOP_KEYS = 1000;

export class TravelDto {
  @IsString()
  @MaxLength(100)
  mode: string;

  @IsNumber()
  @Min(0)
  @Max(1440)
  minutes: number;
}

export class StopDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  place: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  activity?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsOptional()
  @Matches(TIME)
  startTime?: string;

  @IsOptional()
  @Matches(TIME)
  endTime?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  duration?: string;

  @IsOptional()
  @IsNumber()
  @IsLatitude()
  lat?: number;

  @IsOptional()
  @IsNumber()
  @IsLongitude()
  lng?: number;

  @IsOptional()
  @ValidateNested()
  @Type(() => TravelDto)
  travelToNext?: TravelDto;
}

export class SlotDto {
  @IsString()
  @MaxLength(40)
  slot: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  title?: string;

  @IsArray()
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => StopDto)
  places: StopDto[];
}

export class DayDto {
  @IsInt()
  @Min(1)
  day: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  theme?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  area?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  tips?: string;

  @IsArray()
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => SlotDto)
  slots: SlotDto[];
}

export class SaveItineraryDto {
  @IsArray()
  @ArrayMaxSize(31)
  @ValidateNested({ each: true })
  @Type(() => DayDto)
  days: DayDto[];

  @IsArray()
  @ArrayMaxSize(MAX_STOP_KEYS)
  @IsString({ each: true })
  @MaxLength(250, { each: true })
  visited: string[];
}

export class MarkVisitedDto {
  @IsArray()
  @ArrayMaxSize(MAX_STOP_KEYS)
  @IsString({ each: true })
  @MaxLength(250, { each: true })
  stops: string[];

  @IsBoolean()
  visited: boolean;
}
