# Concurrency Integration Test Generator

## Description

인메모리 DB 환경에서 동시성 문제를 검증하는 통합 테스트를 생성합니다.
여러 요청이 동시에 발생할 때 데이터 정합성을 보장하는지 테스트합니다.
TDD 모드(`--tdd`)와 일반 테스트 생성 모드를 지원합니다.

## Usage

### 일반 모드 (이미 구현된 코드에 테스트 추가)
```
/integration-test [파일경로] [함수명]
```

### TDD 모드 (테스트 먼저 작성 → 구현)
```
/integration-test [파일경로] [함수명] --tdd
```

## Instructions

### 공통 사항
- Jest 사용
- Given-When-Then 패턴 사용 (CLAUDE.md 참고)
- 테스트 설명은 한국어로 작성
- 실제 NestJS 모듈 로드 (`Test.createTestingModule`)
- 테스트 파일은 `*.integration.spec.ts` 형식
- **테스트 격리 보장**: beforeEach/afterEach에서 앱 초기화/종료

### 일반 모드 (--tdd 플래그 없음)

1. 지정된 파일에서 함수를 찾아 분석
2. 함수의 입력/출력, 의존성 파악
3. 해당 함수의 동시성 이슈에 집중한 테스트 작성
4. 다음 동시성 테스트 케이스 생성:

   **동시 요청 처리 테스트**:
   - 동일 사용자에 대한 동시 충전/사용 요청
   - Promise.all()을 사용하여 병렬 실행
   - 최종 포인트 값의 정합성 검증
   - 예상 결과와 실제 결과 비교

   **Race Condition 테스트**:
   - 동시에 여러 요청이 같은 데이터를 수정할 때
   - 데이터 손실이 발생하는지 확인
   - 충전/사용 히스토리가 모두 기록되는지 검증

   **포인트 잔액 일관성 테스트**:
   - 여러 사용자가 동시에 포인트 작업 수행
   - 각 사용자별 포인트 정합성 검증
   - 히스토리 합계와 현재 포인트 일치 여부 확인

   **에러 처리 동시성 테스트**:
   - 잔액 부족 상황에서 동시 사용 요청
   - 일부 요청만 성공하는지 확인
   - 성공한 요청 수와 최종 포인트 일치 검증

5. integration.spec.ts 파일에 테스트 추가 (파일이 있으면 기존 내용 유지)

### TDD 모드 (--tdd 플래그 사용)

**IMPORTANT: 반드시 Red-Green-Refactor 사이클 준수**

#### 🔴 RED 단계

1. **파일 생성/확인**:
   - Service 파일이 없으면 빈 클래스만 생성
   - integration.spec.ts 파일이 없으면 기본 구조 생성
   - 이미 있으면 기존 내용 유지

2. **실패하는 동시성 테스트 작성**:
   - 함수명을 기반으로 동시성 이슈 추론
   - Given-When-Then 구조로 동시성 테스트 케이스 작성
   - **의미있는 테스트 작성**: Promise.all()로 실제 병렬 실행하고 정합성 검증
   - 하나의 동시성 테스트 케이스만 먼저 작성 (예: 동시 충전 처리)

3. **RED 확인 안내**:
   ```
   📍 RED 단계 완료
   다음 명령어로 테스트 실패를 확인하세요:
   pnpm test [파일경로].integration.spec.ts

   테스트가 실패하는 것을 확인한 후,
   "GREEN 단계로 넘어가줘" 라고 요청하세요.
   ```

#### 🟢 GREEN 단계

4. **동시성 제어 구현**:
   - 테스트를 통과하는 최소한의 동시성 제어 코드 작성
   - 락(Lock), 뮤텍스(Mutex), 큐(Queue) 등 동시성 제어 메커니즘 추가
   - Service 파일에 메서드 구현/수정

5. **GREEN 확인 안내**:
   ```
   📍 GREEN 단계 완료
   다음 명령어로 테스트 성공을 확인하세요:
   pnpm test [파일경로].integration.spec.ts

   테스트가 성공하면,
   "REFACTOR 단계로 넘어가줘" 또는
   "다음 동시성 테스트 케이스 추가해줘" 라고 요청하세요.
   ```

#### 🔵 REFACTOR 단계

6. **코드 개선**:
   - 동시성 제어 로직 최적화
   - 코드 가독성 개선
   - 성능 개선 (불필요한 대기 시간 제거)
   - 데드락 방지 로직 추가

7. **REFACTOR 확인 안내**:
   ```
   📍 REFACTOR 단계 완료
   테스트를 다시 실행하여 여전히 성공하는지 확인하세요:
   pnpm test [파일경로].integration.spec.ts

   다음 단계:
   - "다음 동시성 테스트 케이스 추가해줘" (예: Race Condition 테스트)
   - "다른 메서드 동시성 TDD 시작해줘" (예: usePoint)
   ```

#### 🔄 반복

8. **추가 동시성 테스트 케이스**:
   - RED → GREEN → REFACTOR 사이클 반복
   - 각 동시성 시나리오마다 단계별 진행
   - 예: Race Condition, 에러 처리, 여러 사용자 동시 처리

## Test Structure

```typescript
describe('PointService 동시성 통합 테스트', () => {
  let app: INestApplication;
  let service: PointService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule], // 전체 모듈 로드
    }).compile();

    app = module.createNestApplication();
    await app.init();
    service = module.get<PointService>(PointService);
  });

  afterEach(async () => {
    await app.close(); // 인메모리 DB 초기화
  });

  describe('chargePoint 동시성', () => {
    it('동일 사용자에 대한 여러 충전 요청이 모두 반영된다', async () => {
      // Given: 동시 충전 요청 준비
      const userId = 1;
      const chargeAmount = 100;
      const concurrentRequests = 10;

      // When: Promise.all()로 병렬 실행
      await Promise.all(
        Array(concurrentRequests)
          .fill(chargeAmount)
          .map(amount => service.chargePoint(userId, amount))
      );

      // Then: 최종 포인트 = 모든 충전 금액의 합
      const result = await service.getPoint(userId);
      expect(result.point).toBe(chargeAmount * concurrentRequests);
    });
  });
});
```

## Examples

### 일반 모드
```bash
/integration-test src/point/point.service.ts chargePoint
```
→ 이미 구현된 `chargePoint` 메서드에 대한 동시성 테스트 생성

### TDD 모드
```bash
/integration-test src/point/point.service.ts chargePoint --tdd
```
→ RED: `chargePoint` 동시성 테스트 먼저 작성
→ 사용자가 "GREEN 단계로 넘어가줘" 요청
→ GREEN: 동시성 제어 최소 구현
→ 사용자가 "REFACTOR 단계로 넘어가줘" 요청
→ REFACTOR: 코드 개선

## Output Format

- 파일 위치: **서비스 파일과 같은 폴더** (예: `src/point/`)
- 파일명: `[서비스명].integration.spec.ts`
- 예: `src/point/point.service.integration.spec.ts`
- **주의**: 하나의 서비스당 하나의 통합 테스트 파일을 사용하여 모든 메서드의 동시성 테스트를 포함

## Key Points

- **인메모리 DB 특성**: 실제 DB 트랜잭션/락이 없으므로 애플리케이션 레벨 동시성 제어 검증
- **격리**: 각 테스트마다 새로운 앱 인스턴스 생성으로 완벽한 격리 보장
- **실제 환경 시뮬레이션**: Mock이 아닌 실제 서비스/테이블 사용
- **200-300ms 지연**: 인메모리 DB의 랜덤 지연을 고려한 테스트 작성
- **정합성 검증**: 포인트 잔액 + 히스토리 데이터 일치 여부 필수 확인
- **함수별 집중**: 특정 함수의 동시성 이슈만 테스트하여 명확한 격리

## TDD Workflow Example

```typescript
// 1. RED - 테스트 먼저 작성
describe('PointService 동시성 통합 테스트', () => {
  let app: INestApplication;
  let service: PointService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    await app.init();
    service = module.get<PointService>(PointService);
  });

  afterEach(async () => {
    await app.close();
  });

  describe('chargePoint 동시성', () => {
    it('동일 사용자에 대한 10개의 동시 충전 요청이 모두 반영된다', async () => {
      // Given
      const userId = 1;
      const chargeAmount = 100;
      const requests = 10;

      // When: 동시에 10번 충전
      await Promise.all(
        Array(requests).fill(null).map(() =>
          service.chargePoint(userId, chargeAmount)
        )
      );

      // Then: 1000원이 충전되어야 함
      const result = await service.getPoint(userId);
      expect(result.point).toBe(1000);

      // 히스토리도 10개 기록되어야 함
      const histories = await service.getHistories(userId);
      expect(histories).toHaveLength(10);
    });
  });
});

// 2. GREEN - 동시성 제어 구현 (예: 뮤텍스 패턴)
private lockMap = new Map<number, Promise<void>>();

async chargePoint(userId: number, amount: number): Promise<UserPoint> {
  // 동시성 제어: 같은 userId는 순차 처리
  const lock = this.lockMap.get(userId) || Promise.resolve();

  const newLock = lock.then(async () => {
    const current = await this.userDb.selectById(userId);
    const newPoint = current.point + amount;
    await this.userDb.insertOrUpdate(userId, newPoint);
    await this.historyDb.insert(userId, amount, TransactionType.CHARGE, Date.now());
  });

  this.lockMap.set(userId, newLock);
  await newLock;
  this.lockMap.delete(userId);

  return this.userDb.selectById(userId);
}

// 3. REFACTOR - 락 로직을 별도 메서드로 추출
private async withLock<T>(userId: number, fn: () => Promise<T>): Promise<T> {
  const lock = this.lockMap.get(userId) || Promise.resolve();
  const newLock = lock.then(fn);
  this.lockMap.set(userId, newLock);
  try {
    return await newLock;
  } finally {
    this.lockMap.delete(userId);
  }
}

async chargePoint(userId: number, amount: number): Promise<UserPoint> {
  return this.withLock(userId, async () => {
    const current = await this.userDb.selectById(userId);
    const newPoint = current.point + amount;
    await this.userDb.insertOrUpdate(userId, newPoint);
    await this.historyDb.insert(userId, amount, TransactionType.CHARGE, Date.now());
    return this.userDb.selectById(userId);
  });
}
```

## Notes

- **TDD 모드에서는 절대 단계를 건너뛰지 않습니다**
- **각 단계마다 사용자의 확인을 기다립니다**
- **한 번에 하나의 동시성 시나리오만 작성합니다**
- **GREEN에서는 완벽한 구조가 아닌 동작하는 동시성 제어를 작성합니다**
- **REFACTOR는 테스트가 계속 통과하는 상태에서 진행합니다**
- **동시성 제어가 필요한 경우**: 락, 뮤텍스, 큐, 세마포어 등 적절한 패턴 선택
