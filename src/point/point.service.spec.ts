import { PointService } from './point.service';
import { UserPointTable } from '../database/user-point.table';
import { PointHistoryTable } from '../database/point-history.table';
import { TransactionType } from './point.model';

describe('PointService', () => {
  let service: PointService;
  let userDb: UserPointTable;
  let historyDb: PointHistoryTable;

  beforeEach(async () => {
    // 매 테스트마다 새로운 인스턴스 생성
    userDb = new UserPointTable();
    historyDb = new PointHistoryTable();
    service = new PointService(userDb, historyDb);
  });

  describe('getPoint', () => {
    it('존재하지 않는 사용자의 포인트를 조회하면 0포인트를 반환한다', async () => {
      // Given: 존재하지 않는 사용자 ID
      const userId = 999;

      // When: 포인트 조회 실행
      const result = await service.getPoint(userId);

      // Then: 기본값 0 포인트 반환
      expect(result.id).toBe(userId);
      expect(result.point).toBe(0);
      expect(result.updateMillis).toBeDefined();
    });

    it('포인트가 있는 사용자를 조회하면 해당 포인트를 반환한다', async () => {
      // Given: 사용자에게 포인트 설정
      const userId = 1;
      const expectedPoint = 500;
      await userDb.insertOrUpdate(userId, expectedPoint);

      // When: 포인트 조회 실행
      const result = await service.getPoint(userId);

      // Then: 설정한 포인트 반환
      expect(result.id).toBe(userId);
      expect(result.point).toBe(expectedPoint);
      expect(result.updateMillis).toBeDefined();
    });
  });

  describe('getHistories', () => {
    it('내역이 없는 사용자를 조회하면 빈 배열을 반환한다', async () => {
      // Given: 내역이 없는 사용자 ID
      const userId = 999;

      // When: 포인트 내역 조회 실행
      const result = await service.getHistories(userId);

      // Then: 빈 배열 반환
      expect(result).toEqual([]);
    });

    it('포인트 내역이 있는 사용자를 조회하면 해당 사용자의 내역만 반환한다', async () => {
      // Given: 사용자에게 포인트 내역 추가
      const userId = 1;
      const otherUserId = 2;

      await historyDb.insert(userId, 100, TransactionType.CHARGE, Date.now());
      await historyDb.insert(userId, 50, TransactionType.USE, Date.now());
      await historyDb.insert(
        otherUserId,
        200,
        TransactionType.CHARGE,
        Date.now(),
      );

      // When: 사용자 1의 포인트 내역 조회
      const result = await service.getHistories(userId);

      // Then: 사용자 1의 내역만 2개 반환
      expect(result).toHaveLength(2);
      expect(result.every((history) => history.userId === userId)).toBe(true);
      expect(result[0].amount).toBe(100);
      expect(result[0].type).toBe(TransactionType.CHARGE);
      expect(result[1].amount).toBe(50);
      expect(result[1].type).toBe(TransactionType.USE);
    });
  });

  describe('chargePoint', () => {
    it('포인트를 충전하면 기존 포인트에 충전 금액이 누적된다', async () => {
      // Given: 사용자에게 기존 포인트 설정
      const userId = 1;
      const currentPoint = 100;
      const chargeAmount = 500;
      await userDb.insertOrUpdate(userId, currentPoint);

      // When: 포인트 충전 실행
      const result = await service.chargePoint(userId, chargeAmount);

      // Then: 기존 포인트 + 충전 금액 = 총 포인트
      expect(result.id).toBe(userId);
      expect(result.point).toBe(currentPoint + chargeAmount);
      expect(result.updateMillis).toBeDefined();
    });

    it('포인트를 충전하면 충전 히스토리가 기록된다', async () => {
      // Given: 사용자 준비
      const userId = 2;
      const chargeAmount = 1000;

      // When: 포인트 충전 실행
      await service.chargePoint(userId, chargeAmount);

      // Then: 충전 히스토리 확인
      const histories = await service.getHistories(userId);
      expect(histories).toHaveLength(1);
      expect(histories[0].userId).toBe(userId);
      expect(histories[0].amount).toBe(chargeAmount);
      expect(histories[0].type).toBe(TransactionType.CHARGE);
    });

    it('0 이하의 금액을 충전하면 예외가 발생한다', async () => {
      // Given: 사용자와 잘못된 금액
      const userId = 3;

      // When & Then: 0 이하 금액 충전 시 예외 발생
      await expect(service.chargePoint(userId, 0)).rejects.toThrow();
      await expect(service.chargePoint(userId, -100)).rejects.toThrow();
    });
  });

  describe('usePoint', () => {
    it('포인트를 사용하면 기존 포인트에서 사용 금액이 차감된다', async () => {
      // Given: 사용자에게 충분한 포인트 설정
      const userId = 10;
      const currentPoint = 5000;
      const useAmount = 1000;
      await userDb.insertOrUpdate(userId, currentPoint);

      // When: 포인트 사용 실행
      const result = await service.usePoint(userId, useAmount);

      // Then: 기존 포인트 - 사용 금액 = 잔여 포인트
      expect(result.id).toBe(userId);
      expect(result.point).toBe(currentPoint - useAmount);
      expect(result.updateMillis).toBeDefined();
    });

    it('포인트를 사용하면 사용 히스토리가 기록된다', async () => {
      // Given: 사용자에게 충분한 포인트 설정
      const userId = 11;
      const currentPoint = 3000;
      const useAmount = 2000;
      await userDb.insertOrUpdate(userId, currentPoint);

      // When: 포인트 사용 실행
      await service.usePoint(userId, useAmount);

      // Then: 사용 히스토리 확인
      const histories = await service.getHistories(userId);
      expect(histories).toHaveLength(1);
      expect(histories[0].userId).toBe(userId);
      expect(histories[0].amount).toBe(useAmount);
      expect(histories[0].type).toBe(TransactionType.USE);
    });

    it('잔액이 부족하면 예외가 발생한다', async () => {
      // Given: 사용자에게 부족한 포인트 설정
      const userId = 12;
      const currentPoint = 500;
      const useAmount = 1000;
      await userDb.insertOrUpdate(userId, currentPoint);

      // When & Then: 잔액 부족 시 예외 발생
      await expect(service.usePoint(userId, useAmount)).rejects.toThrow();
    });

    it('0 이하의 금액을 사용하면 예외가 발생한다', async () => {
      // Given: 사용자
      const userId = 13;

      // When & Then: 0 이하 금액 사용 시 예외 발생
      await expect(service.usePoint(userId, 0)).rejects.toThrow();
      await expect(service.usePoint(userId, -1000)).rejects.toThrow();
    });

    it('1000 단위가 아닌 금액을 사용하면 예외가 발생한다', async () => {
      // Given: 사용자에게 충분한 포인트 설정
      const userId = 14;
      await userDb.insertOrUpdate(userId, 10000);

      // When & Then: 1000 단위가 아닌 금액 사용 시 예외 발생
      await expect(service.usePoint(userId, 500)).rejects.toThrow();
      await expect(service.usePoint(userId, 1500)).rejects.toThrow();
      await expect(service.usePoint(userId, 999)).rejects.toThrow();
    });
  });
});
