import { BadRequestException, Injectable } from '@nestjs/common';
import { UserPointTable } from '../database/user-point.table';
import { PointHistoryTable } from '../database/point-history.table';
import { UserPoint, PointHistory, TransactionType } from './point.model';
import { Mutex } from 'async-mutex';

@Injectable()
export class PointService {
  private readonly userLocks = new Map<number, Mutex>();

  constructor(
    private readonly userDb: UserPointTable,
    private readonly historyDb: PointHistoryTable,
  ) {}

  private getUserLock(userId: number): Mutex {
    if (!this.userLocks.has(userId)) {
      this.userLocks.set(userId, new Mutex());
    }
    return this.userLocks.get(userId)!;
  }

  async getPoint(userId: number): Promise<UserPoint> {
    return await this.userDb.selectById(userId);
  }

  async getHistories(userId: number): Promise<PointHistory[]> {
    return await this.historyDb.selectAllByUserId(userId);
  }

  async chargePoint(userId: number, amount: number): Promise<UserPoint> {
    // 금액 검증
    if (amount <= 0) {
      throw new BadRequestException('충전 금액은 0보다 커야 합니다.');
    }

    // 사용자별 락을 사용하여 동시성 제어
    const lock = this.getUserLock(userId);
    return await lock.runExclusive(async () => {
      // 현재 포인트 조회 및 충전
      const currentPoint = await this.userDb.selectById(userId);
      const newPoint = currentPoint.point + amount;
      const result = await this.userDb.insertOrUpdate(userId, newPoint);

      // 히스토리 기록
      await this.historyDb.insert(
        userId,
        amount,
        TransactionType.CHARGE,
        result.updateMillis,
      );

      return result;
    });
  }

  async usePoint(userId: number, amount: number): Promise<UserPoint> {
    // 금액 검증
    if (amount <= 0) {
      throw new BadRequestException('사용 금액은 0보다 커야 합니다.');
    }

    // 1000 단위 검증
    if (amount % 1000 !== 0) {
      throw new BadRequestException('포인트는 1000 단위로만 사용 가능합니다.');
    }

    // 사용자별 락을 사용하여 동시성 제어
    const lock = this.getUserLock(userId);
    return await lock.runExclusive(async () => {
      // 현재 포인트 조회
      const currentPoint = await this.userDb.selectById(userId);

      // 잔액 확인
      if (currentPoint.point < amount) {
        throw new BadRequestException('포인트 잔액이 부족합니다.');
      }

      // 포인트 차감
      const newPoint = currentPoint.point - amount;
      const result = await this.userDb.insertOrUpdate(userId, newPoint);

      // 히스토리 기록
      await this.historyDb.insert(
        userId,
        amount,
        TransactionType.USE,
        result.updateMillis,
      );

      return result;
    });
  }
}
