# 항해99 1주차 - TDD로 포인트 관리 시스템 구현

NestJS 기반 포인트 관리 시스템을 TDD(테스트 주도 개발) 방식으로 구현한 프로젝트입니다.

## 프로젝트 개요

- **목적**: TDD 학습 및 동시성 제어 패턴 실습
- **데이터베이스**: 인메모리 Fake DB (MySQL/PostgreSQL/TypeORM 미사용)
- **특징**: 200-300ms 랜덤 지연으로 실제 DB 동작 시뮬레이션

## 주요 기능

### 1. 포인트 조회 (getPoint)
- 특정 사용자의 현재 포인트 조회

### 2. 포인트 이력 조회 (getHistories)
- 특정 사용자의 포인트 충전/사용 이력 조회

### 3. 포인트 충전 (chargePoint)
- 포인트 충전 및 이력 기록
- 검증: 충전 금액 > 0

### 4. 포인트 사용 (usePoint)
- 포인트 사용 및 이력 기록
- 검증: 사용 금액 > 0, 1000원 단위, 잔액 확인

---

## 🔐 동시성 제어 방식

### 문제 상황

인메모리 DB 환경에서 여러 요청이 동시에 발생할 때 **Race Condition**이 발생합니다.

```typescript
// 동시성 제어 없는 경우 (문제 발생)
async chargePoint(userId: number, amount: number) {
  const current = await this.userDb.selectById(userId);  // ① 포인트 읽기
  const newPoint = current.point + amount;                // ② 계산
  await this.userDb.insertOrUpdate(userId, newPoint);    // ③ 저장
}

// 시나리오:
// t=0ms   : 요청 A와 B가 동시에 ①을 실행 → 둘 다 포인트 0을 읽음
// t=150ms : 요청 A가 0 + 100 = 100 계산
// t=180ms : 요청 B도 0 + 100 = 100 계산 (A의 저장 전!)
// t=400ms : 요청 A가 100 저장
// t=450ms : 요청 B가 100 저장 (덮어쓰기!)
// 결과: 200이 되어야 하는데 100만 저장됨 ❌
```

### 해결 방법: Mutex (Mutual Exclusion) 패턴

**async-mutex** 라이브러리를 사용하여 사용자별 락을 관리합니다.

#### 1. 라이브러리 설치

```bash
pnpm add async-mutex
```

#### 2. 구현 코드

```typescript
import { Mutex } from 'async-mutex';

@Injectable()
export class PointService {
  // 사용자별 뮤텍스 관리
  private readonly userLocks = new Map<number, Mutex>();

  // 사용자별 락 가져오기
  private getUserLock(userId: number): Mutex {
    if (!this.userLocks.has(userId)) {
      this.userLocks.set(userId, new Mutex());
    }
    return this.userLocks.get(userId)!;
  }

  async chargePoint(userId: number, amount: number): Promise<UserPoint> {
    if (amount <= 0) {
      throw new BadRequestException('충전 금액은 0보다 커야 합니다.');
    }

    // 🔐 뮤텍스로 동시성 제어
    const lock = this.getUserLock(userId);
    return await lock.runExclusive(async () => {
      // 읽기-계산-쓰기가 원자적으로 실행됨
      const currentPoint = await this.userDb.selectById(userId);
      const newPoint = currentPoint.point + amount;
      const result = await this.userDb.insertOrUpdate(userId, newPoint);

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
    // 동일하게 뮤텍스 적용
    const lock = this.getUserLock(userId);
    return await lock.runExclusive(async () => {
      // ... 포인트 사용 로직
    });
  }
}
```

#### 3. 동작 원리

```typescript
// 뮤텍스 적용 후 (정상 동작)
요청 A: [락 획득] → 읽기(0) → 계산(100) → 저장(100) → [락 해제]
요청 B: [대기...] → [락 획득] → 읽기(100) → 계산(200) → 저장(200) → [락 해제] ✅
```

**핵심 개념:**
- **상호 배제 (Mutual Exclusion)**: 한 번에 하나의 작업만 임계 영역에 진입
- **사용자별 락**: 다른 사용자는 동시 처리 가능 (성능 유지)
- **원자적 실행**: 읽기-계산-쓰기가 하나의 트랜잭션처럼 실행

### 테스트 검증

#### 동시성 통합 테스트 작성

```typescript
describe('PointService - chargePoint 동시성 통합 테스트', () => {
  it('동일 사용자에 대한 10개의 동시 충전 요청이 모두 반영된다', async () => {
    // Given
    const userId = 1;
    const chargeAmount = 100;
    const concurrentRequests = 10;

    // When: Promise.all()로 병렬 실행
    await Promise.all(
      Array(concurrentRequests)
        .fill(chargeAmount)
        .map((amount) => service.chargePoint(userId, amount)),
    );

    // Then: 최종 포인트 = 100 * 10 = 1000
    const result = await service.getPoint(userId);
    expect(result.point).toBe(1000); // ✅ 통과
  });
});
```

**테스트 결과:**
- ✅ 10개 동시 충전 요청: PASS
- ✅ 20개 동시 충전 요청: PASS
- ✅ 100개 동시 충전 요청: PASS
- ✅ Race Condition 방지: PASS
- ✅ 여러 사용자 동시 처리: PASS
- ✅ 에러 처리 동시성: PASS

### 대안 방식 비교

| 방식 | 장점 | 단점 | 적합성 |
|------|------|------|--------|
| **Mutex** | 구현 간단, 직관적 | 순서 보장 X | ✅ 현재 프로젝트 |
| **Queue** | 순서 보장 (FIFO) | 복잡도 높음 | 순서가 중요할 때 |
| **Optimistic Lock** | 높은 동시성 | 재시도 로직 필요 | 충돌이 적을 때 |
| **DB Transaction** | DB 레벨 보장 | DB 의존적 | 실제 DB 사용 시 |

### 왜 Mutex를 선택했나?

1. **간단한 구현**: 코드 가독성 우수
2. **사용자별 격리**: 다른 사용자는 병렬 처리 가능
3. **인메모리 DB 특성**: 트랜잭션 없는 환경에 적합
4. **정합성 보장**: 모든 요청이 누락 없이 반영됨

---

## 테스트 전략

### 1. 단위 테스트 (`*.spec.ts`)
- Service 메서드별 로직 테스트
- Mock을 사용하여 격리된 테스트
- 위치: `src/**/*.spec.ts`

### 2. 통합 테스트 (`*.integration.spec.ts`)
- 실제 인메모리 DB와 함께 동작
- 동시성 제어 검증
- 위치: `src/**/*.integration.spec.ts`

### 3. E2E 테스트 (`*.e2e-spec.ts`)
- HTTP API 전체 플로우 테스트
- supertest 사용
- 위치: `test/**/*.e2e-spec.ts`

---

## 실행 방법

### 애플리케이션 실행

```bash
# 개발 모드
pnpm start:dev

# 프로덕션 모드
pnpm start

# 빌드
pnpm build
```

### 테스트 실행

```bash
# 단위 테스트
pnpm test

# 특정 파일 테스트
pnpm test -- point.service.spec.ts

# Watch 모드
pnpm test:watch

# 통합 테스트 (동시성 테스트 포함)
pnpm test -- point.service.integration.spec.ts

# E2E 테스트
pnpm test:e2e

# 커버리지
pnpm test:coverage
```

### 코드 품질

```bash
# Lint
pnpm lint

# Format
pnpm format
```

---

## 프로젝트 구조

```
src/
├── point/
│   ├── point.controller.ts           # API 엔드포인트
│   ├── point.service.ts               # 비즈니스 로직 (뮤텍스 적용)
│   ├── point.service.spec.ts          # 단위 테스트
│   ├── point.service.integration.spec.ts  # 동시성 통합 테스트
│   ├── point.dto.ts                   # DTO
│   └── point.model.ts                 # 모델 정의
├── database/
│   ├── user-point.table.ts            # 인메모리 포인트 테이블
│   └── point-history.table.ts         # 인메모리 이력 테이블
└── app.module.ts                      # 앱 모듈

test/
├── app.e2e-spec.ts                    # E2E 테스트
└── jest-e2e.json                      # E2E 설정
```

---

## 기술 스택

- **Framework**: NestJS 10.3.2
- **Language**: TypeScript 5.1.3
- **Testing**: Jest 29.5.0
- **E2E Testing**: Supertest 6.3.3
- **Concurrency Control**: async-mutex 0.5.0
- **Validation**: class-validator, class-transformer
- **Package Manager**: pnpm

---

## 학습 포인트

1. ✅ **TDD (Test-Driven Development)**
   - Red-Green-Refactor 사이클 준수
   - 테스트 먼저 작성 → 구현 → 리팩토링

2. ✅ **동시성 제어 (Concurrency Control)**
   - Race Condition 이해 및 해결
   - Mutex 패턴 적용
   - 통합 테스트로 검증

3. ✅ **테스트 전략**
   - 단위/통합/E2E 테스트 구분
   - Given-When-Then 패턴
   - 테스트 격리 보장

4. ✅ **NestJS 아키텍처**
   - Controller-Service 계층 분리
   - Dependency Injection
   - 모듈 구조

---

## 참고 자료

- [NestJS 공식 문서](https://docs.nestjs.com/)
- [Jest 공식 문서](https://jestjs.io/)
- [async-mutex GitHub](https://github.com/DirtyHairy/async-mutex)
- [TDD by Example - Kent Beck](https://www.amazon.com/Test-Driven-Development-Kent-Beck/dp/0321146530)

---

## 라이선스

UNLICENSED
