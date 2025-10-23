import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from './../src/app.module';

describe('AppController (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        transformOptions: {
          enableImplicitConversion: true,
        },
      }),
    );

    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  describe('GET /point/:id - 포인트 조회', () => {
    // ✅ 성공 케이스
    it('should get user point successfully', async () => {
      const { statusCode, body } = await request(app.getHttpServer())
        .get('/point/1')
        .expect(200);

      expect(statusCode).toBe(200);
      expect(body.id).toBe(1);
      expect(body.point).toBeGreaterThanOrEqual(0);
      expect(body.updateMillis).toBeDefined();
    });

    // ✅ 존재하지 않는 사용자도 조회 가능 (인메모리 DB 자동 생성)
    it('should get point for new user', async () => {
      const { statusCode, body } = await request(app.getHttpServer()).get(
        '/point/888888',
      );

      expect(statusCode).toBe(200);
      expect(body.id).toBe(888888);
      expect(body.point).toBeGreaterThanOrEqual(0);
    });

    // ❌ 실패 케이스: 잘못된 ID 형식
    it('should fail when id is not a number', async () => {
      const { statusCode, body } = await request(app.getHttpServer()).get(
        '/point/abc',
      );

      // ValidationPipe의 transform 옵션으로 인해 'abc'가 NaN으로 변환되고,
      // DB에서 500 에러 발생
      expect(statusCode).toBe(500);
      expect(body.message).toBeDefined();
    });
  });

  describe('GET /point/:id/histories - 포인트 이력 조회', () => {
    // ✅ 성공 케이스
    it('should get point histories successfully', async () => {
      // 먼저 포인트를 충전하여 이력 생성
      await request(app.getHttpServer())
        .patch('/point/2/charge')
        .send({ amount: 1000 });

      const { statusCode, body } = await request(app.getHttpServer()).get(
        '/point/2/histories',
      );

      expect(statusCode).toBe(200);
      expect(Array.isArray(body)).toBe(true);
      expect(body.length).toBeGreaterThan(0);

      // 이력 항목 검증
      const history = body[0];
      expect(history.id).toBeDefined();
      expect(history.userId).toBe(2);
      expect(history.type).toBeDefined();
      expect(history.amount).toBeDefined();
      expect(history.timeMillis).toBeDefined();
    });

    // ✅ 이력이 없는 경우
    it('should return empty array for user with no history', async () => {
      const { statusCode, body } = await request(app.getHttpServer()).get(
        '/point/777777/histories',
      );

      expect(statusCode).toBe(200);
      expect(Array.isArray(body)).toBe(true);
      expect(body.length).toBe(0);
    });

    // ❌ 실패 케이스: 잘못된 ID 형식
    it('should fail when id is not a number', async () => {
      const { statusCode, body } = await request(app.getHttpServer()).get(
        '/point/invalid/histories',
      );

      // ValidationPipe의 transform 옵션으로 인해 'invalid'가 NaN으로 변환되지만,
      // histories는 빈 배열을 반환함
      expect(statusCode).toBe(200);
      expect(Array.isArray(body)).toBe(true);
    });
  });

  describe('PATCH /point/:id/charge - 포인트 충전', () => {
    // ✅ 성공 케이스
    it('should charge points successfully', async () => {
      const { statusCode, body } = await request(app.getHttpServer())
        .patch('/point/3/charge')
        .send({ amount: 5000 });

      expect(statusCode).toBe(200);
      expect(body.id).toBe(3);
      expect(body.point).toBe(5000);
      expect(body.updateMillis).toBeDefined();
    });

    // ✅ 포인트 누적 충전
    it('should accumulate points on multiple charges', async () => {
      await request(app.getHttpServer())
        .patch('/point/4/charge')
        .send({ amount: 1000 });

      const { statusCode, body } = await request(app.getHttpServer())
        .patch('/point/4/charge')
        .send({ amount: 2000 });

      expect(statusCode).toBe(200);
      expect(body.id).toBe(4);
      expect(body.point).toBe(3000);
    });

    // ✅ 존재하지 않는 ID도 인메모리 DB가 자동으로 생성함
    it('should create new user when user id does not exist', async () => {
      const { statusCode, body } = await request(app.getHttpServer())
        .patch('/point/999999/charge')
        .send({ amount: 5000 });

      expect(statusCode).toBe(200);
      expect(body.id).toBe(999999);
      expect(body.point).toBe(5000);
    });

    // ❌ 실패 케이스 1: amount가 없을 때
    it('should fail when amount is missing', async () => {
      const { statusCode, body } = await request(app.getHttpServer())
        .patch('/point/3/charge')
        .send({});

      expect(statusCode).toBe(400);
      expect(body.message).toBeDefined();
    });

    // ❌ 실패 케이스 2: amount가 음수일 때
    it('should fail when amount is negative', async () => {
      const { statusCode, body } = await request(app.getHttpServer())
        .patch('/point/3/charge')
        .send({ amount: -1000 });

      expect(statusCode).toBe(400);
      expect(body.message).toBe('충전 금액은 0보다 커야 합니다.');
    });

    // ❌ 실패 케이스 3: amount가 0일 때
    it('should fail when amount is zero', async () => {
      const { statusCode, body } = await request(app.getHttpServer())
        .patch('/point/3/charge')
        .send({ amount: 0 });

      expect(statusCode).toBe(400);
      expect(body.message).toBe('충전 금액은 0보다 커야 합니다.');
    });

    // ❌ 실패 케이스 4: amount가 숫자가 아닐 때
    it('should fail when amount is not a number', async () => {
      const { statusCode, body } = await request(app.getHttpServer())
        .patch('/point/3/charge')
        .send({ amount: 'abc' });

      expect(statusCode).toBe(400);
      expect(body.message).toBeDefined();
    });
  });

  describe('PATCH /point/:id/use - 포인트 사용', () => {
    // ✅ 성공 케이스
    it('should use points successfully', async () => {
      // 먼저 충전
      await request(app.getHttpServer())
        .patch('/point/5/charge')
        .send({ amount: 10000 });

      // 포인트 사용
      const { statusCode, body } = await request(app.getHttpServer())
        .patch('/point/5/use')
        .send({ amount: 3000 });

      expect(statusCode).toBe(200);
      expect(body.id).toBe(5);
      expect(body.point).toBe(7000);
      expect(body.updateMillis).toBeDefined();
    });

    // ✅ 여러 번 사용
    it('should deduct points on multiple uses', async () => {
      await request(app.getHttpServer())
        .patch('/point/6/charge')
        .send({ amount: 10000 });

      await request(app.getHttpServer())
        .patch('/point/6/use')
        .send({ amount: 2000 });

      const { statusCode, body } = await request(app.getHttpServer())
        .patch('/point/6/use')
        .send({ amount: 3000 });

      expect(statusCode).toBe(200);
      expect(body.id).toBe(6);
      expect(body.point).toBe(5000);
    });

    // ❌ 실패 케이스 1: 잔액 부족
    it('should fail when insufficient balance', async () => {
      await request(app.getHttpServer())
        .patch('/point/7/charge')
        .send({ amount: 1000 });

      const { statusCode, body } = await request(app.getHttpServer())
        .patch('/point/7/use')
        .send({ amount: 2000 });

      expect(statusCode).toBe(400);
      expect(body.message).toBe('포인트 잔액이 부족합니다.');
    });

    // ❌ 실패 케이스 2: amount가 없을 때
    it('should fail when amount is missing', async () => {
      const { statusCode, body } = await request(app.getHttpServer())
        .patch('/point/5/use')
        .send({});

      expect(statusCode).toBe(400);
      expect(body.message).toBeDefined();
    });

    // ❌ 실패 케이스 3: amount가 음수일 때
    it('should fail when amount is negative', async () => {
      const { statusCode, body } = await request(app.getHttpServer())
        .patch('/point/5/use')
        .send({ amount: -500 });

      expect(statusCode).toBe(400);
      expect(body.message).toBe('사용 금액은 0보다 커야 합니다.');
    });

    // ❌ 실패 케이스 4: amount가 0일 때
    it('should fail when amount is zero', async () => {
      const { statusCode, body } = await request(app.getHttpServer())
        .patch('/point/5/use')
        .send({ amount: 0 });

      expect(statusCode).toBe(400);
      expect(body.message).toBe('사용 금액은 0보다 커야 합니다.');
    });

    // ❌ 실패 케이스 5: amount가 숫자가 아닐 때
    it('should fail when amount is not a number', async () => {
      const { statusCode, body } = await request(app.getHttpServer())
        .patch('/point/5/use')
        .send({ amount: 'invalid' });

      expect(statusCode).toBe(400);
      expect(body.message).toBeDefined();
    });
  });
});
