import { Inject, Injectable } from '@nestjs/common';
import { DB_CONN } from '../db/db.module';
import { CreateWorkoutDto } from './dto/create-workout.dto';
import { Pool } from 'pg';
import { Workout, WorkoutSet, Exercise } from 'src/types/types';

@Injectable()
export class WorkoutsRepository {
  constructor(@Inject(DB_CONN) private db: Pool) {}

  async create(workout: CreateWorkoutDto, userId: number) {
    const result = await this.db.query<Workout>(
      `INSERT INTO workouts(name, user_id) values ($1, $2) RETURNING *`,
      [workout.name, userId],
    );
    return result.rows[0];
  }

  async findAll(userId: number) {
    const result = await this.db.query<Workout>(
      'SELECT * FROM workouts WHERE user_id = $1 ORDER BY performed_at DESC',
      [userId],
    );
    return result.rows;
  }

  async findById(id: number, userId: number) {
    const result = await this.db.query<Workout>(
      'SELECT * FROM workouts WHERE id = $1 AND user_id = $2',
      [id, userId],
    );
    return result.rows[0];
  }

  async update(id: number, userId: number, name: string) {
    const result = await this.db.query<Workout>(
      'UPDATE workouts SET name = $1 WHERE id = $2 AND user_id = $3 RETURNING *',
      [name, id, userId],
    );
    return result.rows[0];
  }

  async delete(id: number, userId: number) {
    await this.db.query('DELETE FROM workouts WHERE id = $1 AND user_id = $2', [
      id,
      userId,
    ]);
  }

  async addExerciseToWorkout(
    workoutId: number,
    exerciseId: number,
    userId: number,
  ) {
    const workout = await this.findById(workoutId, userId);
    if (!workout) return null;
    await this.db.query(
      `INSERT INTO workout_exercises(workout_id, exercise_id) values ($1, $2)`,
      [workoutId, exerciseId],
    );
    return { workout_id: workoutId, exercise_id: exerciseId };
  }

  async getExercisesByWorkout(workoutId: number) {
    const result = await this.db.query<Exercise>(
      `SELECT e.* FROM exercises e
       JOIN workout_exercises we ON e.id = we.exercise_id
       WHERE we.workout_id = $1`,
      [workoutId],
    );
    return result.rows;
  }

  async removeExerciseFromWorkout(workoutId: number, exerciseId: number) {
    await this.db.query(
      `DELETE FROM workout_exercises 
       WHERE workout_id = $1 AND exercise_id = $2`,
      [workoutId, exerciseId],
    );
  }

  async createSet(
    workoutId: number,
    exerciseId: number,
    setNumber: number,
    weight: number,
    reps: number,
    rpe: number | null,
    userId: number,
  ) {
    const workout = await this.findById(workoutId, userId);
    if (!workout) return null;
    const result = await this.db.query<WorkoutSet>(
      `INSERT INTO workout_sets(workout_id, exercise_id, set_number, weight, reps, rpe) values ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [workoutId, exerciseId, setNumber, weight, reps, rpe],
    );
    return result.rows[0];
  }

  async findSetsByWorkout(workoutId: number, userId: number) {
    const workout = await this.findById(workoutId, userId);
    if (!workout) return null;
    const result = await this.db.query<WorkoutSet>(
      'SELECT * FROM workout_sets WHERE workout_id = $1 ORDER BY set_number',
      [workoutId],
    );
    return result.rows;
  }

  async findSetById(id: number, userId: number) {
    const result = await this.db.query<WorkoutSet>(
      `SELECT ws.* FROM workout_sets ws
       JOIN workouts w ON ws.workout_id = w.id
       WHERE ws.id = $1 AND w.user_id = $2`,
      [id, userId],
    );
    return result.rows[0];
  }

  async updateSet(
    id: number,
    userId: number,
    weight: number,
    reps: number,
    rpe: number | null,
  ) {
    const set = await this.findSetById(id, userId);
    if (!set) return null;
    const result = await this.db.query<WorkoutSet>(
      'UPDATE workout_sets SET weight = $1, reps = $2, rpe = $3 WHERE id = $4 RETURNING *',
      [weight, reps, rpe, id],
    );
    return result.rows[0];
  }

  async deleteSet(id: number, userId: number) {
    const set = await this.findSetById(id, userId);
    if (!set) return;
    await this.db.query('DELETE FROM workout_sets WHERE id = $1', [id]);
  }
}
