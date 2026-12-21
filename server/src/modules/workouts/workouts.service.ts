import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateWorkoutDto } from './dto/create-workout.dto';
import { CreateSetDto, UpdateSetDto } from './dto/create-set.dto';
import { WorkoutsRepository } from './workouts.repository';

@Injectable()
export class WorkoutsService {
  constructor(private workoutsRepo: WorkoutsRepository) {}

  async createWorkout(workout: CreateWorkoutDto, userId: number) {
    return this.workoutsRepo.create(workout, userId);
  }

  async findAll(userId: number) {
    return this.workoutsRepo.findAll(userId);
  }

  async findById(id: number, userId: number) {
    const workout = await this.workoutsRepo.findById(id, userId);
    if (!workout) {
      throw new NotFoundException('Workout not found');
    }
    return workout;
  }

  async update(id: number, userId: number, name: string) {
    const workout = await this.workoutsRepo.update(id, userId, name);
    if (!workout) {
      throw new NotFoundException('Workout not found');
    }
    return workout;
  }

  async delete(id: number, userId: number) {
    await this.workoutsRepo.delete(id, userId);
  }

  async addExerciseToWorkout(
    workoutId: number,
    exerciseId: number,
    userId: number,
  ) {
    const result = await this.workoutsRepo.addExerciseToWorkout(
      workoutId,
      exerciseId,
      userId,
    );
    if (!result) {
      throw new NotFoundException('Workout not found');
    }
    return { message: 'Exercise added to workout' };
  }

  async getExercisesByWorkout(workoutId: number, userId: number) {
    const workout = await this.workoutsRepo.findById(workoutId, userId);
    if (!workout) {
      throw new NotFoundException('Workout not found');
    }
    return this.workoutsRepo.getExercisesByWorkout(workoutId);
  }

  async removeExerciseFromWorkout(
    workoutId: number,
    exerciseId: number,
    userId: number,
  ) {
    const workout = await this.workoutsRepo.findById(workoutId, userId);
    if (!workout) {
      throw new NotFoundException('Workout not found');
    }
    await this.workoutsRepo.removeExerciseFromWorkout(workoutId, exerciseId);
    return { message: 'Exercise removed from workout' };
  }

  async createSet(workoutId: number, dto: CreateSetDto, userId: number) {
    const set = await this.workoutsRepo.createSet(
      workoutId,
      dto.exercise_id,
      dto.set_number,
      dto.weight,
      dto.reps,
      null,
      userId,
    );
    if (!set) {
      throw new NotFoundException('Workout not found');
    }
    return set;
  }

  async findSetsByWorkout(workoutId: number, userId: number) {
    const sets = await this.workoutsRepo.findSetsByWorkout(workoutId, userId);
    if (!sets) {
      throw new NotFoundException('Workout not found');
    }
    return sets;
  }

  async updateSet(id: number, userId: number, dto: UpdateSetDto) {
    const set = await this.workoutsRepo.updateSet(
      id,
      userId,
      dto.weight,
      dto.reps,
      null,
    );
    if (!set) {
      throw new NotFoundException('Set not found');
    }
    return set;
  }

  async deleteSet(id: number, userId: number) {
    await this.workoutsRepo.deleteSet(id, userId);
  }
}
