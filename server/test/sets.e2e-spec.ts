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

interface SetRow {
  id: number;
  workout_id: number;
  exercise_id: number;
  set_number: number;
  weight: string;
  reps: number;
  rpe: string | null;
}

describe('Set routes (e2e)', () => {
  let app: INestApplication;
  let db: Pool;
  let alice: TestUser;
  let bob: TestUser;
  let exerciseId: number;
  let workoutId: number;
  const exerciseIds: number[] = [];

  const createSet = async (
    owner: TestUser,
    targetWorkout: number,
    setNumber: number,
    weight: number,
    reps: number,
  ): Promise<number> => {
    const res = await request(httpServer(app))
      .post(`/workouts/${targetWorkout}/sets`)
      .set(authHeader(owner.token))
      .send({ exercise_id: exerciseId, set_number: setNumber, weight, reps })
      .expect(201);
    return (res.body as SetRow).id;
  };

  beforeAll(async () => {
    app = await createTestApp();
    db = await createTestDb();
    alice = await createTestUser(app);
    bob = await createTestUser(app);

    const exerciseName = uniqueName('e2e_dl');
    await request(httpServer(app))
      .post('/exercises')
      .set(authHeader(alice.token))
      .send({ name: exerciseName, target_muscle: 'back' })
      .expect(201);
    const exerciseRowId = await findExerciseId(db, exerciseName);
    if (exerciseRowId === null) {
      throw new Error('fixture exercise was not persisted');
    }
    exerciseId = exerciseRowId;
    exerciseIds.push(exerciseRowId);

    const workoutRes = await request(httpServer(app))
      .post('/workouts')
      .set(authHeader(alice.token))
      .send({ name: uniqueName('e2e_set_workout') })
      .expect(201);
    workoutId = (workoutRes.body as { id: number }).id;
  });

  afterAll(async () => {
    await deleteExercises(db, exerciseIds);
    await deleteTestUser(db, alice.id);
    await deleteTestUser(db, bob.id);
    await db.end();
    await closeTestApp(app);
  });

  const server = () => httpServer(app);

  describe('authentication', () => {
    it('rejects PATCH /sets/:id without a token', async () => {
      await request(server())
        .patch('/sets/1')
        .send({ weight: 100, reps: 5 })
        .expect(401);
    });

    it('rejects DELETE /sets/:id without a token', async () => {
      await request(server()).delete('/sets/1').expect(401);
    });
  });

  it('PATCH /sets/:id updates weight and reps', async () => {
    const setId = await createSet(alice, workoutId, 1, 100, 5);

    const res = await request(server())
      .patch(`/sets/${setId}`)
      .set(authHeader(alice.token))
      .send({ weight: 102.5, reps: 6 })
      .expect(200);
    const body = res.body as SetRow;
    expect(body.id).toBe(setId);
    expect(Number(body.weight)).toBeCloseTo(102.5);
    expect(body.reps).toBe(6);
  });

  it('PATCH /sets/:id returns 404 for an unknown id', async () => {
    await request(server())
      .patch('/sets/99999999')
      .set(authHeader(alice.token))
      .send({ weight: 100, reps: 5 })
      .expect(404);
  });

  it('PATCH /sets/:id returns 404 for another user set', async () => {
    const aliceSet = await createSet(alice, workoutId, 2, 100, 5);

    await request(server())
      .patch(`/sets/${aliceSet}`)
      .set(authHeader(bob.token))
      .send({ weight: 1, reps: 1 })
      .expect(404);

    const check = await request(server())
      .get(`/workouts/${workoutId}/sets`)
      .set(authHeader(alice.token))
      .expect(200);
    const rows = check.body as SetRow[];
    const unchanged = rows.find((row) => row.id === aliceSet);
    expect(unchanged).toBeDefined();
    expect(Number(unchanged?.weight)).toBeCloseTo(100);
  });

  it('PATCH /sets/:id rejects an invalid payload with 400', async () => {
    const setId = await createSet(alice, workoutId, 3, 100, 5);

    await request(server())
      .patch(`/sets/${setId}`)
      .set(authHeader(alice.token))
      .send({ reps: 0 })
      .expect(400);

    await request(server())
      .patch(`/sets/${setId}`)
      .set(authHeader(alice.token))
      .send({ weight: 'heavy', reps: 5, coach: 'nobody' })
      .expect(400);
  });

  it('DELETE /sets/:id removes the set', async () => {
    const setId = await createSet(alice, workoutId, 4, 100, 5);

    await request(server())
      .delete(`/sets/${setId}`)
      .set(authHeader(alice.token))
      .expect(200);

    const check = await request(server())
      .get(`/workouts/${workoutId}/sets`)
      .set(authHeader(alice.token))
      .expect(200);
    const ids = (check.body as SetRow[]).map((row) => row.id);
    expect(ids).not.toContain(setId);
  });

  it('DELETE /sets/:id is idempotent for an unknown id', async () => {
    await request(server())
      .delete('/sets/99999999')
      .set(authHeader(alice.token))
      .expect(200);
  });

  it('DELETE /sets/:id does not remove another user set', async () => {
    const aliceSet = await createSet(alice, workoutId, 5, 80, 10);

    await request(server())
      .delete(`/sets/${aliceSet}`)
      .set(authHeader(bob.token))
      .expect(200);

    const check = await request(server())
      .get(`/workouts/${workoutId}/sets`)
      .set(authHeader(alice.token))
      .expect(200);
    const ids = (check.body as SetRow[]).map((row) => row.id);
    expect(ids).toContain(aliceSet);
  });
});
