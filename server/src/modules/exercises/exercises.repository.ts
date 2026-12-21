import { Inject, Injectable } from '@nestjs/common';
import { DB_CONN } from '../db/db.module';
import { Pool } from 'pg';
import { CreateExerciseDto } from './dto/create-exercise.dto';
import { Exercise } from 'src/types/types';

@Injectable()
export class ExercisesRepository {
  constructor(@Inject(DB_CONN) private db: Pool) {}

  async findAll() {
    const result = await this.db.query<Exercise>(
      'SELECT * FROM exercises ORDER BY name',
    );
    return result.rows;
  }

  async findById(id: number) {
    const result = await this.db.query<Exercise>(
      'SELECT * FROM exercises WHERE id = $1',
      [id],
    );
    return result.rows[0];
  }

  async create(exercise: CreateExerciseDto) {
    const result = await this.db.query<Exercise>(
      `INSERT INTO exercises(name, target_muscle) values($1, $2) RETURNING *`,
      [exercise.name, exercise.target_muscle],
    );
    return result.rows[0];
  }

  async update(id: number, name: string, targetMuscle: string) {
    const result = await this.db.query<Exercise>(
      'UPDATE exercises SET name = $1, target_muscle = $2 WHERE id = $3 RETURNING *',
      [name, targetMuscle, id],
    );
    return result.rows[0];
  }

  async delete(id: number) {
    await this.db.query('DELETE FROM exercises WHERE id = $1', [id]);
  }
}
