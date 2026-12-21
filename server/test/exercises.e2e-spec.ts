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
  signExpired,
  signWithSecret,
  TestUser,
  uniqueName,
  MessageResponse,
} from './utils';

interface ExerciseRow {
  id: number;
  name: string;
  target_muscle: string;
}

describe('Exercise routes (e2e)', () => {
  let app: INestApplication;
  let db: Pool;
  let user: TestUser;
  const exerciseIds: number[] = [];

  beforeAll(async () => {
    app = await createTestApp();
    db = await createTestDb();
    user = await createTestUser(app);
  });

  afterAll(async () => {
    await deleteExercises(db, exerciseIds);
    await deleteTestUser(db, user.id);
    await db.end();
    await closeTestApp(app);
  });

  const server = () => httpServer(app);

  const createExercise = async (
    name: string,
    targetMuscle = 'chest',
  ): Promise<number> => {
    await request(server())
      .post('/exercises')
      .set(authHeader(user.token))
      .send({ name, target_muscle: targetMuscle })
      .expect(201);
    const id = await findExerciseId(db, name);
    if (id === null) {
      throw new Error(`exercise "${name}" was not persisted`);
    }
    exerciseIds.push(id);
    return id;
  };

  describe('authentication', () => {
    it('rejects requests without a token', async () => {
      await request(server()).get('/exercises').expect(401);
    });

    it('rejects a malformed bearer token', async () => {
      await request(server())
        .get('/exercises')
        .set(authHeader('not-a-jwt'))
        .expect(401);
    });

    it('rejects a token signed with a different secret', async () => {
      const token = signWithSecret(
        { sub: user.id, username: user.username, email: user.email },
        'attacker-secret',
      );
      await request(server())
        .get('/exercises')
        .set(authHeader(token))
        .expect(401);
    });

    it('rejects an expired token', async () => {
      const token = signExpired({
        sub: user.id,
        username: user.username,
        email: user.email,
      });
      await request(server())
        .get('/exercises')
        .set(authHeader(token))
        .expect(401);
    });

    it('rejects a token for a deleted user', async () => {
      const ghost = await createTestUser(app);
      const token = ghost.token;
      await deleteTestUser(db, ghost.id);
      await request(server())
        .get('/exercises')
        .set(authHeader(token))
        .expect(401);
    });
  });

  it('POST /exercises creates an exercise', async () => {
    const name = uniqueName('e2e_bench');
    const res = await request(server())
      .post('/exercises')
      .set(authHeader(user.token))
      .send({ name, target_muscle: 'chest' })
      .expect(201);
    expect((res.body as MessageResponse).message).toBe('Exercise added');

    const id = await findExerciseId(db, name);
    if (id === null) {
      throw new Error('exercise was not persisted');
    }
    exerciseIds.push(id);
  });

  it('POST /exercises rejects an invalid payload with 400', async () => {
    await request(server())
      .post('/exercises')
      .set(authHeader(user.token))
      .send({ name: uniqueName('e2e_no_muscle') })
      .expect(400);
  });

  it('POST /exercises rejects unknown fields with 400', async () => {
    await request(server())
      .post('/exercises')
      .set(authHeader(user.token))
      .send({
        name: uniqueName('e2e_extra'),
        target_muscle: 'back',
        notes: 'should be rejected',
      })
      .expect(400);
  });

  it('GET /exercises returns the created exercise', async () => {
    const name = uniqueName('e2e_squat');
    await createExercise(name, 'legs');

    const res = await request(server())
      .get('/exercises')
      .set(authHeader(user.token))
      .expect(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name, target_muscle: 'legs' }),
      ]),
    );
  });

  it('GET /exercises/:id returns a single exercise', async () => {
    const name = uniqueName('e2e_ohp');
    const id = await createExercise(name, 'shoulders');

    const res = await request(server())
      .get(`/exercises/${id}`)
      .set(authHeader(user.token))
      .expect(200);
    const body = res.body as ExerciseRow;
    expect(body.id).toBe(id);
    expect(body.name).toBe(name);
    expect(body.target_muscle).toBe('shoulders');
  });

  it('GET /exercises/:id returns 404 for an unknown id', async () => {
    await request(server())
      .get('/exercises/99999999')
      .set(authHeader(user.token))
      .expect(404);
  });

  it('GET /exercises/:id returns 400 for a non-numeric id', async () => {
    await request(server())
      .get('/exercises/not-a-number')
      .set(authHeader(user.token))
      .expect(400);
  });

  it('PATCH /exercises/:id updates the exercise', async () => {
    const name = uniqueName('e2e_row');
    const id = await createExercise(name, 'back');

    const res = await request(server())
      .patch(`/exercises/${id}`)
      .set(authHeader(user.token))
      .send({ name: `${name}_updated`, target_muscle: 'lats' })
      .expect(200);
    const body = res.body as ExerciseRow;
    expect(body.name).toBe(`${name}_updated`);
    expect(body.target_muscle).toBe('lats');
  });

  it('PATCH /exercises/:id returns 404 for an unknown id', async () => {
    await request(server())
      .patch('/exercises/99999999')
      .set(authHeader(user.token))
      .send({ name: 'ghost', target_muscle: 'none' })
      .expect(404);
  });

  it('PATCH /exercises/:id rejects an invalid payload with 400', async () => {
    const name = uniqueName('e2e_patch_bad');
    const id = await createExercise(name);

    await request(server())
      .patch(`/exercises/${id}`)
      .set(authHeader(user.token))
      .send({ name: 42 })
      .expect(400);
  });

  it('DELETE /exercises/:id removes the exercise', async () => {
    const name = uniqueName('e2e_del');
    const id = await createExercise(name);

    await request(server())
      .delete(`/exercises/${id}`)
      .set(authHeader(user.token))
      .expect(204);

    await request(server())
      .get(`/exercises/${id}`)
      .set(authHeader(user.token))
      .expect(404);
  });

  it('DELETE /exercises/:id returns 404 for an unknown id', async () => {
    await request(server())
      .delete('/exercises/99999999')
      .set(authHeader(user.token))
      .expect(404);
  });
});
