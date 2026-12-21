import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateExerciseDto } from './dto/create-exercise.dto';
import { ExercisesRepository } from './exercises.repository';

@Injectable()
export class ExercisesService {
  constructor(private exercisesRepo: ExercisesRepository) {}

  async findAll() {
    return this.exercisesRepo.findAll();
  }

  async findById(id: number) {
    const exercise = await this.exercisesRepo.findById(id);
    if (!exercise) {
      throw new NotFoundException('Exercise not found');
    }
    return exercise;
  }

  async createExercise(exercise: CreateExerciseDto) {
    await this.exercisesRepo.create(exercise);
    return { message: 'Exercise added' };
  }

  async updateExercise(id: number, dto: CreateExerciseDto) {
    const exercise = await this.exercisesRepo.update(
      id,
      dto.name,
      dto.target_muscle,
    );
    if (!exercise) {
      throw new NotFoundException('Exercise not found');
    }
    return exercise;
  }

  async deleteExercise(id: number) {
    const exercise = await this.exercisesRepo.findById(id);
    if (!exercise) {
      throw new NotFoundException('Exercise not found');
    }
    await this.exercisesRepo.delete(id);
  }
}
