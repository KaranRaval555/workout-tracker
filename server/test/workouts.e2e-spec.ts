import { INestApplication } from '@nestjs/common';
import { Pool } from 'pg';
import request from 'supertest';
import {
  authHeader,
  closeTestApp,
  createTestApp,
  createTestDb,
  createTestUser,
  deleteExercises,
  deleteTestUser,
  findExerciseId,
  httpServer,
  TestUser,
  uniqueName,
} from './utils';

interface WorkoutRow {
  id: number;
  name: string;
  user_id: number;
  performed_at: string;
}

interface SetRow {
  id: number;
  workout_id: number;
  exercise_id: number;
  set_number: number;
  weight: string;
  reps: number;
  rpe: string | null;
}

interface ExerciseRow {
  id: number;
  name: string;
}

describe('Workout routes (e2e)', () => {
  let app: INestApplication;
  let db: Pool;
  let alice: TestUser;
  let bob: TestUser;
  let exerciseId: number;
  const exerciseIds: number[] = [];

  beforeAll(async () => {
    app = await createTestApp();
    db = await createTestDb();
    alice = await createTestUser(app);
    bob = await createTestUser(app);

    const exerciseName = uniqueName('e2e_bp');
    await request(httpServer(app))
      .post('/exercises')
      .set(authHeader(alice.token))
      .send({ name: exerciseName, target_muscle: 'chest' })
      .expect(201);
    const id = await findExerciseId(db, exerciseName);
    if (id === null) {
      throw new Error('fixture exercise was not persisted');
    }
    exerciseId = id;
    exerciseIds.push(id);
  });

  afterAll(async () => {
    await deleteExercises(db, exerciseIds);
    await deleteTestUser(db, alice.id);
    await deleteTestUser(db, bob.id);
    await db.end();
    await closeTestApp(app);
  });

  const server = () => httpServer(app);

  const createWorkout = async (
    owner: TestUser,
    name: string,
  ): Promise<number> => {
    const res = await request(server())
      .post('/workouts')
      .set(authHeader(owner.token))
      .send({ name })
      .expect(201);
    return (res.body as WorkoutRow).id;
  };

  describe('authentication', () => {
    it('rejects GET /workouts without a token', async () => {
      await request(server()).get('/workouts').expect(401);
    });

    it('rejects POST /workouts without a token', async () => {
      await request(server())
        .post('/workouts')
        .send({ name: 'nope' })
        .expect(401);
    });

    it('rejects GET /workouts/:id/sets without a token', async () => {
      await request(server()).get('/workouts/1/sets').expect(401);
    });
  });

  it('POST /workouts creates a workout for the current user', async () => {
    const name = uniqueName('e2e_push');
    const res = await request(server())
      .post('/workouts')
      .set(authHeader(alice.token))
      .send({ name })
      .expect(201);
    const body = res.body as WorkoutRow;
    expect(body.id).toEqual(expect.any(Number));
    expect(body.name).toBe(name);
    expect(body.user_id).toBe(alice.id);
  });

  it('POST /workouts rejects an empty name with 400', async () => {
    await request(server())
      .post('/workouts')
      .set(authHeader(alice.token))
      .send({ name: '' })
      .expect(400);
  });

  it('POST /workouts rejects unknown fields with 400', async () => {
    await request(server())
      .post('/workouts')
      .set(authHeader(alice.token))
      .send({ name: uniqueName('e2e_x'), coach: 'nobody' })
      .expect(400);
  });

  it('GET /workouts returns only the current user workouts', async () => {
    const aliceWorkout = await createWorkout(
      alice,
      uniqueName('e2e_alice_only'),
    );
    const bobWorkout = await createWorkout(bob, uniqueName('e2e_bob_only'));

    const res = await request(server())
      .get('/workouts')
      .set(authHeader(alice.token))
      .expect(200);
    const rows = res.body as WorkoutRow[];
    const ids = rows.map((row) => row.id);
    expect(ids).toContain(aliceWorkout);
    expect(ids).not.toContain(bobWorkout);
    expect(rows.every((row) => row.user_id === alice.id)).toBe(true);
  });

  it('GET /workouts/:id returns a workout', async () => {
    const name = uniqueName('e2e_leg_day');
    const id = await createWorkout(alice, name);

    const res = await request(server())
      .get(`/workouts/${id}`)
      .set(authHeader(alice.token))
      .expect(200);
    const body = res.body as WorkoutRow;
    expect(body.id).toBe(id);
    expect(body.name).toBe(name);
    expect(body.user_id).toBe(alice.id);
  });

  it('GET /workouts/:id returns 404 for another user workout', async () => {
    const bobWorkout = await createWorkout(bob, uniqueName('e2e_bob_priv'));

    await request(server())
      .get(`/workouts/${bobWorkout}`)
      .set(authHeader(alice.token))
      .expect(404);
  });

  it('GET /workouts/:id returns 404 for an unknown id', async () => {
    await request(server())
      .get('/workouts/99999999')
      .set(authHeader(alice.token))
      .expect(404);
  });

  it('GET /workouts/:id returns 400 for a non-numeric id', async () => {
    await request(server())
      .get('/workouts/abc')
      .set(authHeader(alice.token))
      .expect(400);
  });

  it('PATCH /workouts/:id renames the workout', async () => {
    const id = await createWorkout(alice, uniqueName('e2e_old_name'));
    const name = uniqueName('e2e_new_name');

    const res = await request(server())
      .patch(`/workouts/${id}`)
      .set(authHeader(alice.token))
      .send({ name })
      .expect(200);
    expect((res.body as WorkoutRow).name).toBe(name);
  });

  it('PATCH /workouts/:id returns 404 for another user workout', async () => {
    const bobWorkout = await createWorkout(bob, uniqueName('e2e_bob_patch'));

    await request(server())
      .patch(`/workouts/${bobWorkout}`)
      .set(authHeader(alice.token))
      .send({ name: 'hacked' })
      .expect(404);
  });

  it('PATCH /workouts/:id rejects an invalid payload with 400', async () => {
    const id = await createWorkout(alice, uniqueName('e2e_patch_bad'));

    await request(server())
      .patch(`/workouts/${id}`)
      .set(authHeader(alice.token))
      .send({ name: 123 })
      .expect(400);
  });

  it('POST /workouts/:id/exercises links an exercise to a workout', async () => {
    const id = await createWorkout(alice, uniqueName('e2e_link'));

    const res = await request(server())
      .post(`/workouts/${id}/exercises`)
      .set(authHeader(alice.token))
      .send({ exercise_id: exerciseId })
      .expect(201);
    expect(res.body).toEqual({ message: 'Exercise added to workout' });

    const list = await request(server())
      .get(`/workouts/${id}/exercises`)
      .set(authHeader(alice.token))
      .expect(200);
    expect(list.body).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: exerciseId })]),
    );
  });

  it('POST /workouts/:id/exercises returns 404 for an unknown workout', async () => {
    await request(server())
      .post('/workouts/99999999/exercises')
      .set(authHeader(alice.token))
      .send({ exercise_id: exerciseId })
      .expect(404);
  });

  it('POST /workouts/:id/exercises rejects a non-integer exercise_id with 400', async () => {
    const id = await createWorkout(alice, uniqueName('e2e_bad_link'));

    await request(server())
      .post(`/workouts/${id}/exercises`)
      .set(authHeader(alice.token))
      .send({ exercise_id: 'abc' })
      .expect(400);
  });

  it('GET /workouts/:id/exercises returns 404 for an unknown workout', async () => {
    await request(server())
      .get('/workouts/99999999/exercises')
      .set(authHeader(alice.token))
      .expect(404);
  });

  it('DELETE /workouts/:id/exercises/:exerciseId unlinks the exercise', async () => {
    const id = await createWorkout(alice, uniqueName('e2e_unlink'));
    await request(server())
      .post(`/workouts/${id}/exercises`)
      .set(authHeader(alice.token))
      .send({ exercise_id: exerciseId })
      .expect(201);

    await request(server())
      .delete(`/workouts/${id}/exercises/${exerciseId}`)
      .set(authHeader(alice.token))
      .expect(204);

    const list = await request(server())
      .get(`/workouts/${id}/exercises`)
      .set(authHeader(alice.token))
      .expect(200);
    const rows = list.body as ExerciseRow[];
    expect(rows.map((row) => row.id)).not.toContain(exerciseId);
  });

  it('DELETE /workouts/:id/exercises/:exerciseId returns 404 for another user workout', async () => {
    const bobWorkout = await createWorkout(bob, uniqueName('e2e_bob_unlink'));

    await request(server())
      .delete(`/workouts/${bobWorkout}/exercises/${exerciseId}`)
      .set(authHeader(alice.token))
      .expect(404);
  });

  it('DELETE /workouts/:id/exercises/:exerciseId returns 404 for an unknown workout', async () => {
    await request(server())
      .delete(`/workouts/99999999/exercises/${exerciseId}`)
      .set(authHeader(alice.token))
      .expect(404);
  });

  it('POST /workouts/:id/sets creates a set', async () => {
    const id = await createWorkout(alice, uniqueName('e2e_set_post'));

    const res = await request(server())
      .post(`/workouts/${id}/sets`)
      .set(authHeader(alice.token))
      .send({ exercise_id: exerciseId, set_number: 1, weight: 100.5, reps: 5 })
      .expect(201);
    const body = res.body as SetRow;
    expect(body.id).toEqual(expect.any(Number));
    expect(body.workout_id).toBe(id);
    expect(body.exercise_id).toBe(exerciseId);
    expect(body.set_number).toBe(1);
    expect(Number(body.weight)).toBeCloseTo(100.5);
    expect(body.reps).toBe(5);
  });

  it('POST /workouts/:id/sets returns 404 for an unknown workout', async () => {
    await request(server())
      .post('/workouts/99999999/sets')
      .set(authHeader(alice.token))
      .send({ exercise_id: exerciseId, set_number: 1, weight: 100, reps: 5 })
      .expect(404);
  });

  it('POST /workouts/:id/sets rejects an invalid payload with 400', async () => {
    const id = await createWorkout(alice, uniqueName('e2e_set_bad'));

    await request(server())
      .post(`/workouts/${id}/sets`)
      .set(authHeader(alice.token))
      .send({ exercise_id: exerciseId, set_number: 0, weight: -1, reps: 0 })
      .expect(400);

    await request(server())
      .post(`/workouts/${id}/sets`)
      .set(authHeader(alice.token))
      .send({ exercise_id: exerciseId })
      .expect(400);
  });

  it('GET /workouts/:id/sets returns sets ordered by set number', async () => {
    const id = await createWorkout(alice, uniqueName('e2e_set_order'));
    const base = { exercise_id: exerciseId };
    await request(server())
      .post(`/workouts/${id}/sets`)
      .set(authHeader(alice.token))
      .send({ ...base, set_number: 3, weight: 120, reps: 3 })
      .expect(201);
    await request(server())
      .post(`/workouts/${id}/sets`)
      .set(authHeader(alice.token))
      .send({ ...base, set_number: 1, weight: 100, reps: 8 })
      .expect(201);
    await request(server())
      .post(`/workouts/${id}/sets`)
      .set(authHeader(alice.token))
      .send({ ...base, set_number: 2, weight: 110, reps: 5 })
      .expect(201);

    const res = await request(server())
      .get(`/workouts/${id}/sets`)
      .set(authHeader(alice.token))
      .expect(200);
    const rows = res.body as SetRow[];
    expect(rows.map((row) => row.set_number)).toEqual([1, 2, 3]);
  });

  it('GET /workouts/:id/sets returns 404 for an unknown workout', async () => {
    await request(server())
      .get('/workouts/99999999/sets')
      .set(authHeader(alice.token))
      .expect(404);
  });

  it('GET /workouts/:id/sets returns 404 for another user workout', async () => {
    const bobWorkout = await createWorkout(bob, uniqueName('e2e_bob_sets'));

    await request(server())
      .get(`/workouts/${bobWorkout}/sets`)
      .set(authHeader(alice.token))
      .expect(404);
  });

  it('DELETE /workouts/:id removes the workout', async () => {
    const id = await createWorkout(alice, uniqueName('e2e_del_workout'));

    await request(server())
      .delete(`/workouts/${id}`)
      .set(authHeader(alice.token))
      .expect(200);

    await request(server())
      .get(`/workouts/${id}`)
      .set(authHeader(alice.token))
      .expect(404);
  });

  it('DELETE /workouts/:id is idempotent for an unknown id', async () => {
    await request(server())
      .delete('/workouts/99999999')
      .set(authHeader(alice.token))
      .expect(200);
  });

  it('DELETE /workouts/:id leaves another user workout intact', async () => {
    const bobWorkout = await createWorkout(bob, uniqueName('e2e_bob_del'));

    await request(server())
      .delete(`/workouts/${bobWorkout}`)
      .set(authHeader(alice.token))
      .expect(200);

    await request(server())
      .get(`/workouts/${bobWorkout}`)
      .set(authHeader(bob.token))
      .expect(200);
  });
});
