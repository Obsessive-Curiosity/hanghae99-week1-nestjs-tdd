# E2E Test Generator from Controller

## Description

Controller 파일을 분석하여 해당 API 엔드포인트에 대한 E2E 테스트를 자동 생성합니다.

## Usage

```bash
/e2e-test <controller-relative-path>
```

## Arguments

- `<controller-relative-path>`: Controller 파일의 상대 경로 (예: `src/point/point.controller.ts`)

## Instructions

### 1. Controller 분석

1. 지정된 controller 파일 읽기
2. 모든 엔드포인트 추출:
   - HTTP 메서드 (@Get, @Post, @Patch, @Delete 등)
   - 경로 (@Controller, 메서드 데코레이터)
   - 파라미터 (@Param, @Query, @Body)
   - 반환 타입

### 2. E2E 테스트 생성

기존 `test/app.e2e-spec.ts` 파일에 테스트 케이스 추가:

#### 필수 요소:

- **`describe()` 블록**: 각 엔드포인트별로 그룹화
- **성공 케이스**: 정상 요청/응답 테스트
- **실패 케이스**: 다음 항목들 포함
  - 필수 파라미터 누락
  - 잘못된 데이터 타입
  - 유효성 검증 실패 (음수, 0, 범위 초과 등)
  - 존재하지 않는 리소스
- **응답 검증**:
  - HTTP 상태 코드
  - 응답 body 구조
  - 응답 데이터 값
  - 에러 메시지

#### 테스트 구조 예시:

```typescript
describe('[HTTP_METHOD] [ENDPOINT_PATH]', () => {
  // ✅ 성공 케이스
  it('should [성공 시나리오 설명]', async () => {
    const { statusCode, body } = await request(app.getHttpServer())
      .[http_method]('[endpoint]')
      .send({ /* request body */ });

    expect(statusCode).toBe(200);
    expect(body.id).toBeDefined();
    // ... 추가 검증
  });

  // ❌ 실패 케이스 1
  it('should fail when [실패 조건]', async () => {
    const { statusCode, body } = await request(app.getHttpServer())
      .[http_method]('[endpoint]')
      .send({ /* invalid data */ });

    expect(statusCode).toBe(400);
    expect(body.message).toBe('[에러 메시지]');
  });

  // ❌ 실패 케이스 2, 3, ...
});
```

### 3. 참고 사항

- **기존 테스트 스타일 유지**: `test/app.e2e-spec.ts`의 작성 스타일 따르기
- **Supertest 사용**: `request(app.getHttpServer())`
- **ValidationPipe 고려**: DTO 유효성 검증 테스트 포함
- **인메모리 DB 특성**: 서버 재시작 시 데이터 초기화됨
- **데이터 의존성**: 테스트 순서에 따라 데이터가 누적될 수 있음

### 4. 워크플로우

1. Controller 파일 읽기 및 분석
2. 모든 엔드포인트에 대한 테스트 케이스 생성
3. `test/app.e2e-spec.ts`에 새로운 테스트 추가
4. 생성된 테스트 실행: `pnpm test:e2e`
5. 결과 리포트

## Example

```bash
/e2e-test src/point/point.controller.ts
```

위 명령은 다음 엔드포인트들에 대한 E2E 테스트를 생성:
- `GET /point/:id` - 포인트 조회
- `GET /point/:id/histories` - 포인트 이력 조회
- `PATCH /point/:id/charge` - 포인트 충전
- `PATCH /point/:id/use` - 포인트 사용

## Output

- 기존 `test/app.e2e-spec.ts` 파일에 테스트 추가
- 각 엔드포인트별로 성공/실패 케이스 포함
- 실행 가능한 완전한 테스트 코드
