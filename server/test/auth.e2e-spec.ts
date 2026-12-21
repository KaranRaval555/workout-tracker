import { INestApplication } from '@nestjs/common';
import { Pool } from 'pg';
import request from 'supertest';
import {
  authHeader,
  closeTestApp,
  createTestApp,
  createTestDb,
  createTestUser,
  decodeClaims,
  deleteTestUser,
  httpServer,
  TEST_PASSWORD,
  uniqueName,
  LoginResponse,
  MessageResponse,
} from './utils';

describe('Auth routes (e2e)', () => {
  let app: INestApplication;
  let db: Pool;
  const userIds: number[] = [];

  beforeAll(async () => {
    app = await createTestApp();
    db = await createTestDb();
  });

  afterAll(async () => {
    for (const id of userIds) {
      await deleteTestUser(db, id);
    }
    await db.end();
    await closeTestApp(app);
  });

  const server = () => httpServer(app);

  it('POST /auth/signup creates an account', async () => {
    const username = uniqueName('e2e_signup');
    const email = `${username}@example.com`;

    const res = await request(server())
      .post('/auth/signup')
      .send({ username, email, password: TEST_PASSWORD })
      .expect(201);
    expect((res.body as MessageResponse).message).toBe(
      'User account created successfully',
    );

    const login = await request(server())
      .post('/auth/login')
      .send({ key: username, password: TEST_PASSWORD })
      .expect(200);
    const { access_token } = login.body as LoginResponse;
    expect(typeof access_token).toBe('string');

    const decoded = decodeClaims(access_token);
    if (!decoded) {
      throw new Error('JWT could not be decoded');
    }
    expect(decoded.username).toBe(username);
    expect(decoded.email).toBe(email);
    userIds.push(decoded.sub);
  });

  it('POST /auth/signup rejects a weak password with 400', async () => {
    const username = uniqueName('e2e_weak');
    const res = await request(server())
      .post('/auth/signup')
      .send({
        username,
        email: `${username}@example.com`,
        password: 'weak',
      })
      .expect(400);
    expect(JSON.stringify(res.body)).toContain('Password is too weak');
  });

  it('POST /auth/signup rejects an invalid email with 400', async () => {
    await request(server())
      .post('/auth/signup')
      .send({
        username: uniqueName('e2e_bademail'),
        email: 'not-an-email',
        password: TEST_PASSWORD,
      })
      .expect(400);
  });

  it('POST /auth/signup rejects a short username with 400', async () => {
    await request(server())
      .post('/auth/signup')
      .send({
        username: 'ab',
        email: `${uniqueName('e2e_short')}@example.com`,
        password: TEST_PASSWORD,
      })
      .expect(400);
  });

  it('POST /auth/signup rejects unknown fields with 400', async () => {
    await request(server())
      .post('/auth/signup')
      .send({
        username: uniqueName('e2e_extra'),
        email: `${uniqueName('e2e_extra')}@example.com`,
        password: TEST_PASSWORD,
        is_admin: true,
      })
      .expect(400);
  });

  it('POST /auth/login returns a JWT accepted by protected routes', async () => {
    const user = await createTestUser(app);
    userIds.push(user.id);

    await request(server())
      .get('/workouts')
      .set(authHeader(user.token))
      .expect(200);
  });

  it('POST /auth/login accepts the email as login key', async () => {
    const user = await createTestUser(app);
    userIds.push(user.id);

    const res = await request(server())
      .post('/auth/login')
      .send({ key: user.email, password: TEST_PASSWORD })
      .expect(200);
    expect((res.body as LoginResponse).access_token).toEqual(
      expect.any(String),
    );
  });

  it('POST /auth/login rejects a wrong password with 401', async () => {
    const user = await createTestUser(app);
    userIds.push(user.id);

    const res = await request(server())
      .post('/auth/login')
      .send({ key: user.username, password: 'WrongPassw0rd!' })
      .expect(401);
    expect((res.body as MessageResponse).message).toBe('Invalid credentials');
  });

  it('POST /auth/login rejects an unknown account with 401', async () => {
    const res = await request(server())
      .post('/auth/login')
      .send({ key: uniqueName('e2e_nobody'), password: TEST_PASSWORD })
      .expect(401);
    expect((res.body as MessageResponse).message).toBe('Invalid credentials');
  });

  it('POST /auth/login rejects an empty payload with 400', async () => {
    await request(server()).post('/auth/login').send({}).expect(400);
  });
});
