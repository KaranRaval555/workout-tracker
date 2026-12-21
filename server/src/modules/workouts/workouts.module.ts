import { Module } from '@nestjs/common';
import { WorkoutsService } from './workouts.service';
import { WorkoutsController, SetsController } from './workouts.controller';
import { WorkoutsRepository } from './workouts.repository';

@Module({
  controllers: [WorkoutsController, SetsController],
  providers: [WorkoutsService, WorkoutsRepository],
})
export class WorkoutsModule {}
