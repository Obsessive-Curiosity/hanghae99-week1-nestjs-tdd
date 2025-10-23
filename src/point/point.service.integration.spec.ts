import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { AppModule } from '../app.module';
import { PointService } from './point.service';

describe('PointService - chargePoint 동시성 통합 테스트', () => {
  let app: INestApplication;
  let service: PointService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [AppModule], // 전체 모듈 로드 (실제 환경 시뮬레이션)
    }).compile();

    app = module.createNestApplication();
    await app.init();
    service = module.get<PointService>(PointService);
  });

  afterEach(async () => {
    await app.close(); // 인메모리 DB 초기화
  });

  describe('동시 요청 처리 테스트', () => {
    it('동일 사용자에 대한 10개의 동시 충전 요청이 모두 반영된다', async () => {
      // Given: 동시 충전 요청 준비
      const userId = 1;
      const chargeAmount = 100;
      const concurrentRequests = 10;

      // When: Promise.all()로 병렬 실행
      await Promise.all(
        Array(concurrentRequests)
          .fill(chargeAmount)
          .map((amount) => service.chargePoint(userId, amount)),
      );

      // Then: 최종 포인트 = 모든 충전 금액의 합 (100 * 10 = 1000)
      const result = await service.getPoint(userId);
      expect(result.point).toBe(chargeAmount * concurrentRequests);
    });
  });
});

describe('PointService - usePoint 동시성 통합 테스트', () => {
  let app: INestApplication;
  let service: PointService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [AppModule], // 전체 모듈 로드 (실제 환경 시뮬레이션)
    }).compile();

    app = module.createNestApplication();
    await app.init();
    service = module.get<PointService>(PointService);
  });

  afterEach(async () => {
    await app.close(); // 인메모리 DB 초기화
  });

  describe('동시 요청 처리 테스트', () => {
    it('동일 사용자에 대한 10개의 동시 사용 요청이 모두 반영된다', async () => {
      // Given: 충분한 포인트를 먼저 충전
      const userId = 100;
      await service.chargePoint(userId, 10000); // 10,000원 충전

      const useAmount = 1000;
      const concurrentRequests = 10;

      // When: Promise.all()로 병렬 실행
      await Promise.all(
        Array(concurrentRequests)
          .fill(useAmount)
          .map((amount) => service.usePoint(userId, amount)),
      );

      // Then: 최종 포인트 = 초기 포인트 - 모든 사용 금액의 합
      // 10000 - (1000 * 10) = 0
      const result = await service.getPoint(userId);
      expect(result.point).toBe(10000 - useAmount * concurrentRequests);
    });
  });
});
