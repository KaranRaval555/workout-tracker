import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import { Pool } from 'pg';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { DB_CONN } from '../src/modules/db/db.module';

export const TEST_PASSWORD = 'E2eTestPassw0rd!';

export interface TestUser {
  id: number;
  username: string;
  email: string;
  password: string;
  token: string;
}

export interface JwtClaims {
  sub: number;
  username: string;
  email: string;
}

export interface LoginResponse {
  access_token: string;
}

export interface MessageResponse {
  message: string;
}

export interface IdRow {
  id: number;
}

let uniqueCounter = 0;

export function uniqueName(prefix: string): string {
  uniqueCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${process.pid}_${uniqueCounter}`;
}

export function authHeader(token: string): { Authorization: string } {
  return { Authorization: `Bearer ${token}` };
}

export function httpServer(app: INestApplication): App {
  return app.getHttpServer() as App;
}

// Mirrors the bootstrap in src/main.ts (validation pipe + swagger).
export async function createTestApp(): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  const app = moduleRef.createNestApplication();

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Workout Tracker API')
    .setDescription('REST API for the workout tracker backend')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup(
    'docs',
    app,
    SwaggerModule.createDocument(app, swaggerConfig),
    { swaggerOptions: { persistAuthorization: true } },
  );

  await app.init();
  return app;
}

export async function createTestDb(): Promise<Pool> {
  const db = new Pool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
  });
  try {
    await db.query('SELECT 1');
  } catch (err) {
    await db.end();
    throw new Error(
      `Postgres is not reachable at ${process.env.DB_HOST}:${process.env.DB_PORT}. ` +
        'Start a local Postgres and apply ' +
        'server/migrations before running e2e tests. ' +
        `(${err instanceof Error ? err.message : String(err)})`,
    );
  }
  return db;
}

export async function closeTestApp(app: INestApplication): Promise<void> {
  try {
    await app.get<Pool>(DB_CONN).end();
  } catch {
    // pool may already be closed
  }
  await app.close();
}

export async function createTestUser(app: INestApplication): Promise<TestUser> {
  const username = uniqueName('e2e_user');
  const email = `${username}@example.com`;
  const server = httpServer(app);

  await request(server)
    .post('/auth/signup')
    .send({ username, email, password: TEST_PASSWORD })
    .expect(201);

  const login = await request(server)
    .post('/auth/login')
    .send({ key: username, password: TEST_PASSWORD })
    .expect(200);
  const { access_token } = login.body as LoginResponse;
  const claims = decodeClaims(access_token);
  if (!claims) {
    throw new Error('login did not return a decodable JWT');
  }

  return {
    id: claims.sub,
    username,
    email,
    password: TEST_PASSWORD,
    token: access_token,
  };
}

export function decodeClaims(token: string): JwtClaims | null {
  const claims = new JwtService({}).decode<JwtClaims | string | null>(token);
  if (!claims || typeof claims === 'string') {
    return null;
  }
  return claims;
}

export function signWithSecret(claims: JwtClaims, secret: string): string {
  return new JwtService({
    secret,
    signOptions: { expiresIn: '1h' },
  }).sign(claims);
}

export function signExpired(claims: JwtClaims): string {
  return new JwtService({
    secret: process.env.JWT_SECRET ?? 'unset-secret',
  }).sign({
    ...claims,
    exp: Math.floor(Date.now() / 1000) - 60,
  });
}

export async function deleteTestUser(db: Pool, userId: number): Promise<void> {
  await db.query(
    'DELETE FROM workout_sets WHERE workout_id IN (SELECT id FROM workouts WHERE user_id = $1)',
    [userId],
  );
  await db.query(
    'DELETE FROM workout_exercises WHERE workout_id IN (SELECT id FROM workouts WHERE user_id = $1)',
    [userId],
  );
  await db.query('DELETE FROM workouts WHERE user_id = $1', [userId]);
  await db.query('DELETE FROM users WHERE id = $1', [userId]);
}

export async function deleteExercises(
  db: Pool,
  exerciseIds: number[],
): Promise<void> {
  for (const id of exerciseIds) {
    await db.query('DELETE FROM exercises WHERE id = $1', [id]);
  }
}

export async function findExerciseId(
  db: Pool,
  name: string,
): Promise<number | null> {
  const result = await db.query<IdRow>(
    'SELECT id FROM exercises WHERE name = $1 ORDER BY id DESC LIMIT 1',
    [name],
  );
  return result.rows[0]?.id ?? null;
}
