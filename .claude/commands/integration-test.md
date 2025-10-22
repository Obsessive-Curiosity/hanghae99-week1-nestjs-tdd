# Concurrency Integration Test Generator

## Description

인메모리 DB 환경에서 동시성 문제를 검증하는 통합 테스트를 생성합니다.
여러 요청이 동시에 발생할 때 데이터 정합성을 보장하는지 테스트합니다.

## Usage

/integration-test [도메인명]

## Instructions

1. 지정된 도메인의 서비스와 사용하는 테이블(UserPointTable, PointHistoryTable) 분석
2. 동시성 이슈가 발생할 수 있는 메서드 식별 (포인트 충전/사용 등)
3. 다음 동시성 테스트 케이스 생성:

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

4. 실제 NestJS 모듈을 로드하여 통합 테스트 환경 구성
5. 인메모리 DB를 사용하므로 각 테스트 후 새로운 모듈 인스턴스 생성
6. Given-When-Then 패턴 사용

## Test Structure

```typescript
describe('[도메인명] 동시성 통합 테스트', () => {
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

  describe('동시 충전 테스트', () => {
    it('동일 사용자에 대한 여러 충전 요청이 모두 반영된다', async () => {
      // Given: 동시 충전 요청 준비
      // When: Promise.all()로 병렬 실행
      // Then: 최종 포인트 = 모든 충전 금액의 합
    });
  });
});
```

## Example

/integration-test point

## Output Format

- 파일 위치: `test/integration/[도메인명]/`
- 파일명: `[도메인명]-concurrency.integration.spec.ts`

## Key Points

- **인메모리 DB 특성**: 실제 DB 트랜잭션/락이 없으므로 애플리케이션 레벨 동시성 제어 검증
- **격리**: 각 테스트마다 새로운 앱 인스턴스 생성으로 완벽한 격리 보장
- **실제 환경 시뮬레이션**: Mock이 아닌 실제 서비스/테이블 사용
- **200-300ms 지연**: 인메모리 DB의 랜덤 지연을 고려한 테스트 작성
- **정합성 검증**: 포인트 잔액 + 히스토리 데이터 일치 여부 필수 확인
