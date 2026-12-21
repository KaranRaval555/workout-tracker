import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import { WorkoutsService } from './workouts.service';
import {
  AddExerciseDto,
  CreateWorkoutDto,
  UpdateWorkoutDto,
} from './dto/create-workout.dto';
import { CreateSetDto, UpdateSetDto } from './dto/create-set.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

interface AuthUser {
  id: number;
  username: string;
  email: string;
}

const getUserId = (req: unknown): number => {
  return (req as { user: AuthUser }).user.id;
};

@ApiTags('workouts')
@ApiBearerAuth()
@Controller('workouts')
@UseGuards(JwtAuthGuard)
export class WorkoutsController {
  constructor(private readonly workoutService: WorkoutsService) {}

  @Get()
  findAll(@Request() req: unknown) {
    return this.workoutService.findAll(getUserId(req));
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number, @Request() req: unknown) {
    return this.workoutService.findById(id, getUserId(req));
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  createWorkout(@Body() dto: CreateWorkoutDto, @Request() req: unknown) {
    return this.workoutService.createWorkout(dto, getUserId(req));
  }

  @Patch(':id')
  updateWorkout(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateWorkoutDto,
    @Request() req: unknown,
  ) {
    return this.workoutService.update(id, getUserId(req), body.name);
  }

  @Delete(':id')
  deleteWorkout(
    @Param('id', ParseIntPipe) id: number,
    @Request() req: unknown,
  ) {
    return this.workoutService.delete(id, getUserId(req));
  }

  @Post(':id/exercises')
  @HttpCode(HttpStatus.CREATED)
  addExerciseToWorkout(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: AddExerciseDto,
    @Request() req: unknown,
  ) {
    return this.workoutService.addExerciseToWorkout(
      id,
      body.exercise_id,
      getUserId(req),
    );
  }

  @Get(':id/exercises')
  getExercises(@Param('id', ParseIntPipe) id: number, @Request() req: unknown) {
    return this.workoutService.getExercisesByWorkout(id, getUserId(req));
  }

  @Delete(':id/exercises/:exerciseId')
  @HttpCode(HttpStatus.NO_CONTENT)
  removeExercise(
    @Param('id', ParseIntPipe) id: number,
    @Param('exerciseId', ParseIntPipe) exerciseId: number,
    @Request() req: unknown,
  ) {
    return this.workoutService.removeExerciseFromWorkout(
      id,
      exerciseId,
      getUserId(req),
    );
  }

  @Get(':id/sets')
  getSets(@Param('id', ParseIntPipe) id: number, @Request() req: unknown) {
    return this.workoutService.findSetsByWorkout(id, getUserId(req));
  }

  @Post(':id/sets')
  @HttpCode(HttpStatus.CREATED)
  createSet(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateSetDto,
    @Request() req: unknown,
  ) {
    return this.workoutService.createSet(id, dto, getUserId(req));
  }
}

@ApiTags('sets')
@ApiBearerAuth()
@Controller('sets')
@UseGuards(JwtAuthGuard)
export class SetsController {
  constructor(private readonly workoutService: WorkoutsService) {}

  @Patch(':id')
  updateSet(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateSetDto,
    @Request() req: unknown,
  ) {
    return this.workoutService.updateSet(id, getUserId(req), dto);
  }

  @Delete(':id')
  deleteSet(@Param('id', ParseIntPipe) id: number, @Request() req: unknown) {
    return this.workoutService.deleteSet(id, getUserId(req));
  }
}
