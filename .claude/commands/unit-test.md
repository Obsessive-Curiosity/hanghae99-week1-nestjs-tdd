# Unit Test Generator

## Description

특정 함수에 대한 단위 테스트를 생성합니다.
TDD 모드(`--tdd`)와 일반 테스트 생성 모드를 지원합니다.

## Usage

### 일반 모드 (이미 구현된 코드에 테스트 추가)
```
/unit-test [파일경로] [함수명]
```

### TDD 모드 (테스트 먼저 작성 → 구현)
```
/unit-test [파일경로] [함수명] --tdd
```

## Instructions

### 공통 사항
- Jest 사용
- Given-When-Then 패턴 사용 (CLAUDE.md 참고)
- 테스트 설명은 한국어로 작성
- **Fake DB 사용 (Mock 사용 금지)**: 인메모리 Table 클래스를 직접 사용
- 테스트 파일은 `*.spec.ts` 형식
- **테스트 격리 보장**: beforeEach에서 `new` 키워드로 매번 새로운 인스턴스 생성

### 일반 모드 (--tdd 플래그 없음)

1. 지정된 파일에서 함수를 찾아 분석
2. 함수의 입력/출력, 의존성 파악
3. 이미 구현된 코드를 기반으로 테스트 작성
4. 다음 케이스들을 포함:
   - 정상 동작 케이스 (happy path)
   - 경계값 테스트 (edge cases)
   - 에러 처리 테스트
5. spec.ts 파일에 테스트 추가 (파일이 있으면 기존 내용 유지)

### TDD 모드 (--tdd 플래그 사용)

**IMPORTANT: 반드시 Red-Green-Refactor 사이클 준수**

#### 🔴 RED 단계

1. **파일 생성/확인**:
   - Service 파일이 없으면 빈 클래스만 생성
   - spec.ts 파일이 없으면 기본 구조 생성
   - 이미 있으면 기존 내용 유지

2. **실패하는 테스트 작성**:
   - 함수명을 기반으로 요구사항 추론
   - Given-When-Then 구조로 테스트 케이스 작성
   - **의미있는 테스트 작성**: 단순히 "정의되어 있는지" 체크하지 말고, 실제 비즈니스 로직 검증
   - **실제 데이터 사용**: Given에서 DB에 데이터를 세팅하고, 그 데이터가 제대로 반환되는지 검증
   - 하나의 테스트 케이스만 먼저 작성 (예: happy path)

3. **RED 확인 안내**:
   ```
   📍 RED 단계 완료
   다음 명령어로 테스트 실패를 확인하세요:
   npm test -- [파일명].spec.ts

   테스트가 실패하는 것을 확인한 후,
   "GREEN 단계로 넘어가줘" 라고 요청하세요.
   ```

#### 🟢 GREEN 단계

4. **최소 구현**:
   - 테스트를 통과하는 최소한의 코드만 작성
   - 완벽한 코드 걱정 말고 일단 동작만 하게
   - Service 파일에 메서드 구현

5. **GREEN 확인 안내**:
   ```
   📍 GREEN 단계 완료
   다음 명령어로 테스트 성공을 확인하세요:
   npm test -- [파일명].spec.ts

   테스트가 성공하면,
   "REFACTOR 단계로 넘어가줘" 또는
   "다음 테스트 케이스 추가해줘" 라고 요청하세요.
   ```

#### 🔵 REFACTOR 단계

6. **코드 개선**:
   - **중복 검증 제거**: DB 레이어에서 이미 검증하는 로직은 Service에서 중복 검증하지 않기
   - 코드 가독성 개선
   - 중복 제거
   - **필요한 경우에만** 비즈니스 로직 검증 추가

7. **REFACTOR 확인 안내**:
   ```
   📍 REFACTOR 단계 완료
   테스트를 다시 실행하여 여전히 성공하는지 확인하세요:
   npm test -- [파일명].spec.ts

   다음 단계:
   - "다음 테스트 케이스 추가해줘" (예: 에러 케이스)
   - "다음 메서드 TDD 시작해줘" (예: chargePoint)
   ```

#### 🔄 반복

8. **추가 테스트 케이스**:
   - RED → GREEN → REFACTOR 사이클 반복
   - 각 테스트 케이스마다 단계별 진행
   - 예: 에러 케이스, 경계값 케이스 등

## Examples

### 일반 모드
```bash
/unit-test src/point/point.service.ts getPoint
```
→ 이미 구현된 `getPoint` 메서드에 대한 테스트 생성

### TDD 모드
```bash
/unit-test src/point/point.service.ts getPoint --tdd
```
→ RED: `getPoint` 테스트 먼저 작성
→ 사용자가 "GREEN 단계로 넘어가줘" 요청
→ GREEN: 최소 구현
→ 사용자가 "REFACTOR 단계로 넘어가줘" 요청
→ REFACTOR: 코드 개선

## Output Format

- 파일 위치: 원본 파일과 같은 디렉토리
- Service 파일: `[파일명].service.ts`
- 테스트 파일: `[파일명].service.spec.ts`

## TDD Workflow Example

```typescript
// 테스트 설정: beforeEach에서 매번 새 인스턴스 생성
describe('PointService', () => {
  let service: PointService;
  let userDb: UserPointTable;
  let historyDb: PointHistoryTable;

  beforeEach(() => {
    // 매 테스트마다 새로운 인스턴스 생성 (테스트 격리)
    userDb = new UserPointTable();
    historyDb = new PointHistoryTable();
    service = new PointService(userDb, historyDb);
  });

  // 1. RED - 테스트 먼저 작성
  describe('getPoint', () => {
    it('포인트가 있는 사용자를 조회하면 해당 포인트를 반환한다', async () => {
      // Given: 사용자에게 실제 포인트 설정 (Mock 아님!)
      const userId = 1;
      const expectedPoint = 500;
      await userDb.insertOrUpdate(userId, expectedPoint);

      // When: 포인트 조회 실행
      const result = await service.getPoint(userId);

      // Then: 설정한 포인트가 정확히 반환되는지 검증
      expect(result.id).toBe(userId);
      expect(result.point).toBe(expectedPoint);
      expect(result.updateMillis).toBeDefined();
    });
  });
});

// 2. GREEN - 최소 구현
async getPoint(userId: number): Promise<UserPoint> {
  return await this.userDb.selectById(userId);
}

// 3. REFACTOR - 개선
// DB에서 이미 userId 검증을 하므로 Service에서 중복 검증 불필요
// 코드가 이미 충분히 간결하므로 추가 리팩토링 불필요
```

## Best Practices (중요!)

### 1. 테스트 격리
- **반드시** `beforeEach`에서 `new` 키워드로 새 인스턴스 생성
- NestJS `Test.createTestingModule()` 사용 금지 (싱글톤 문제)
- 각 테스트가 독립적으로 실행되도록 보장

### 2. Fake DB 사용
- Mock/Spy 사용하지 않기
- 실제 인메모리 Table 클래스를 직접 사용
- Given 단계에서 실제로 데이터 insert/update 후 검증

### 3. 의미있는 테스트 작성
- ❌ 나쁜 예: `expect(result).toBeDefined()`, `expect(Array.isArray(result)).toBe(true)`
- ✅ 좋은 예: `expect(result.point).toBe(500)`, `expect(result).toHaveLength(2)`
- 실제 비즈니스 로직과 데이터를 검증할 것

### 4. 중복 검증 제거
- DB 레이어에서 이미 하는 검증은 Service에서 반복하지 않기
- 예: `UserPointTable.isValidId()`가 있으면 Service에서 userId 검증 불필요
- 단일 책임 원칙 준수

### 5. 테스트 설명
- 구체적인 행동을 설명: "사용자의 포인트를 조회한다" (X)
- 기대 결과 포함: "포인트가 있는 사용자를 조회하면 해당 포인트를 반환한다" (O)

## 테스트 철학: 고전파 (Classical/Detroit School)

이 프로젝트는 **고전파 TDD**를 따릅니다. 런던파가 아닙니다!

### 고전파의 특징 (우리가 사용하는 방식)

#### ✅ 실제 협력 객체 사용
```typescript
beforeEach(() => {
  // Mock이 아닌 실제 Table 인스턴스 사용
  userDb = new UserPointTable();
  historyDb = new PointHistoryTable();
  service = new PointService(userDb, historyDb);
});
```

#### ✅ 상태(State) 기반 검증
```typescript
it('포인트를 충전하면 충전 히스토리가 기록된다', async () => {
  // 실제로 DB에 insert하고, 실제로 조회해서 검증
  await service.chargePoint(userId, 500);
  const histories = await service.getHistories(userId);

  // 결과 상태를 검증
  expect(histories).toHaveLength(1);
  expect(histories[0].amount).toBe(500);
  expect(histories[0].type).toBe(TransactionType.CHARGE);
});
```

#### ✅ 실제 동작 흐름 검증
- **결과 값** 검증: `expect(result.point).toBe(600)`
- **데이터 상태** 검증: `expect(histories).toHaveLength(1)`
- Mock 호출 여부가 아닌 **실제 비즈니스 결과** 검증

### 런던파는 사용하지 않음 (참고용)

#### ❌ Mock/Spy 사용 (런던파)
```typescript
// 이렇게 하지 않습니다!
beforeEach(async () => {
  const module = await Test.createTestingModule({
    providers: [
      PointService,
      {
        provide: UserPointTable,
        useValue: {
          selectById: jest.fn(),
          insertOrUpdate: jest.fn(),
        },
      },
    ],
  }).compile();
});
```

#### ❌ 행위(Behavior) 기반 검증 (런던파)
```typescript
// 이렇게 하지 않습니다!
it('포인트를 충전하면 충전 히스토리가 기록된다', async () => {
  jest.spyOn(userDb, 'selectById').mockResolvedValue({ point: 100 });

  await service.chargePoint(userId, 500);

  // 메서드 호출 검증 (행위 검증) - 우리는 이렇게 하지 않음
  expect(historyDb.insert).toHaveBeenCalledWith(
    userId,
    500,
    TransactionType.CHARGE,
    expect.any(Number)
  );
});
```

### 고전파를 선택한 이유

1. **Fake DB 활용** - 인메모리 Map/Array로 실제 DB 동작 시뮬레이션 가능
2. **리팩토링 안전성** - 내부 구현이 바뀌어도 테스트는 깨지지 않음
3. **테스트 신뢰도 높음** - 실제 협력 객체들과 통합하여 동작 검증
4. **간단한 테스트 코드** - Mock 설정 없이 Given-When-Then만으로 충분
5. **실제 버그 발견** - Mock이 아닌 실제 객체 사용으로 통합 이슈 조기 발견

### 참고 자료
- Martin Fowler, Kent Beck이 선호하는 방식
- "Growing Object-Oriented Software, Guided by Tests" 책과는 다른 접근
- 단위 테스트 vs 통합 테스트의 경계가 모호해지는 장점

## Notes

- **TDD 모드에서는 절대 단계를 건너뛰지 않습니다**
- **각 단계마다 사용자의 확인을 기다립니다**
- **한 번에 하나의 테스트 케이스만 작성합니다**
- **GREEN에서는 완벽한 코드가 아닌 동작하는 코드를 작성합니다**
- **REFACTOR는 테스트가 계속 통과하는 상태에서 진행합니다**
- **고전파 TDD를 따릅니다 - Mock 대신 실제 객체, 상태 기반 검증**
