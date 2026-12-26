import { Module } from '@nestjs/common';
import { PlaceSearchController } from './place-search.controller.js';
import { PlaceSearchService } from './place-search.service.js';

@Module({
  controllers: [PlaceSearchController],
  providers: [PlaceSearchService],
})
export class PlaceSearchModule {}
