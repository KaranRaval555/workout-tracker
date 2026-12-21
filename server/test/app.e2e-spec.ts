import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { closeTestApp, createTestApp, httpServer } from './utils';

describe('App (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await closeTestApp(app);
  });

  const server = () => httpServer(app);

  it('returns 404 for unknown routes', () => {
    return request(server()).get('/').expect(404);
  });

  it('requires authentication for protected routes', () => {
    return request(server()).get('/exercises').expect(401);
  });

  it('serves Swagger UI at /docs', () => {
    return request(server()).get('/docs').expect(200);
  });

  it('serves an OpenAPI document covering every API route', async () => {
    const res = await request(server()).get('/docs-json').expect(200);
    const { paths } = res.body as { paths: Record<string, unknown> };

    const expectedPaths = [
      '/auth/signup',
      '/auth/login',
      '/exercises',
      '/exercises/{id}',
      '/workouts',
      '/workouts/{id}',
      '/workouts/{id}/exercises',
      '/workouts/{id}/sets',
      '/sets/{id}',
    ];
    for (const path of expectedPaths) {
      expect(paths).toHaveProperty(path);
    }
  });
});
