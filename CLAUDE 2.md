# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a **TDD (Test-Driven Development) learning project** built with NestJS for point management system. It uses in-memory database implementations (not real databases) for rapid testing and development without external dependencies.

## Key Architecture

### Database Layer (src/database/)
- **IMPORTANT**: This project does NOT use MySQL/PostgreSQL/TypeORM
- Uses in-memory mock databases: `UserPointTable` (Map), `PointHistoryTable` (Array)
- Simulate database latency with random delays (200-300ms)
- **DO NOT modify these table classes** - treat as read-only database APIs
- Data is lost on server restart (in-memory only)

## TDD로 구현할 기능
구현할 4가지 기능 (TDD로 개발):

#### 1. getPoint() - 포인트 조회
- **RED**: "사용자의 포인트를 조회한다" 테스트 작성
- **GREEN**: `userDb.selectById()` 호출하여 반환
- **REFACTOR**: 필요시 개선

#### 2. getPointHistory() - 포인트 이력 조회
- **RED**: "사용자의 포인트 이력을 조회한다" 테스트 작성
- **GREEN**: `historyDb.selectAllByUserId()` 호출하여 반환
- **REFACTOR**: 필요시 개선

#### 3. chargePoint() - 포인트 충전
- **RED**: "포인트를 정상적으로 충전한다" 테스트 작성
- **GREEN**: 현재 포인트 조회 → 누적 계산 → DB 저장
- **REFACTOR**: 검증 로직 추가
- **RED**: "0 이하 금액은 예외 발생" 테스트 작성
- **GREEN**: amount 검증 추가
- **RED**: "충전 시 히스토리 기록" 테스트 작성
- **GREEN**: `historyDb.insert()` 호출 추가
- **REFACTOR**: 최종 정리

#### 4. usePoint() - 포인트 사용
- **RED**: "포인트를 정상적으로 사용한다" 테스트 작성
- **GREEN**: 현재 포인트 조회 → 차감 계산 → DB 저장
- **REFACTOR**: 검증 로직 추가
- **RED**: "잔액 부족 시 예외 발생" 테스트 작성
- **GREEN**: 잔액 검증 추가
- **RED**: "0 이하 금액은 예외 발생" 테스트 작성
- **GREEN**: amount 검증 추가
- **RED**: "사용 시 히스토리 기록" 테스트 작성
- **GREEN**: `historyDb.insert()` 호출 추가
- **REFACTOR**: 최종 정리

TransactionType enum: `CHARGE` (충전) and `USE` (사용)

## Development Commands

### Running the application
```bash
npm run start:dev    # Development mode with watch
npm run start        # Production mode
npm run build        # Build the project
```

### Testing
```bash
npm test                  # Run all unit tests
npm run test:watch        # Run tests in watch mode
npm run test:coverage     # Run tests with coverage report
npm run test:e2e          # Run e2e tests
npm run test:debug        # Debug tests with inspector
```

### Code Quality
```bash
npm run lint             # Run ESLint with auto-fix
npm run format           # Format code with Prettier
```

## TDD 개발 프로세스

### **필수: 항상 Red-Green-Refactor 사이클을 따를 것**

이 프로젝트는 **반드시** 엄격한 TDD 원칙을 따라야 합니다. 테스트 없이 구현 코드를 작성하지 마세요.

### Red-Green-Refactor 사이클

#### 🔴 **RED 단계 - 실패하는 테스트 먼저 작성**
1. **구현 전에**, 실패하는 테스트를 먼저 작성
2. 테스트를 실행하여 실패를 확인 (테스트가 의미있는지 검증)
3. Given-When-Then 구조로 테스트 작성:
   ```typescript
   it('포인트를 조회한다', async () => {
     // Given: 테스트 준비 (Mock 데이터, 초기 상태)
     const userId = 1;
     const mockData = { id: userId, point: 100, updateMillis: Date.now() };
     jest.spyOn(userDb, 'selectById').mockResolvedValue(mockData);

     // When: 실행 (테스트할 메서드 호출)
     const result = await service.getPoint(userId);

     // Then: 검증 (결과 확인)
     expect(result).toEqual(mockData);
     expect(userDb.selectById).toHaveBeenCalledWith(userId);
   });
   ```
4. **테스트 실행**: `npm test -- <파일명>.spec.ts`로 RED 확인

#### 🟢 **GREEN 단계 - 최소한의 구현**
1. 테스트를 통과하는 **최소한의 코드**만 작성
2. 완벽한 코드 걱정 말고 - 일단 동작하게만 만들기
3. 테스트 실행하여 통과 확인
4. 최소 구현 예시:
   ```typescript
   async getPoint(userId: number): Promise<UserPoint> {
     return await this.userDb.selectById(userId);
   }
   ```
5. **테스트 실행**: GREEN으로 바뀌는지 확인

#### 🔵 **REFACTOR 단계 - 코드 품질 개선**
1. 코드 구조, 가독성, 성능 개선
2. 에러 핸들링, 검증 로직 추가
3. 재사용 가능한 로직 추출
4. **테스트를 계속 실행**하여 GREEN 유지 확인
5. 리팩토링 예시:
   ```typescript
   async getPoint(userId: number): Promise<UserPoint> {
     if (userId <= 0) {
       throw new BadRequestException('유효하지 않은 사용자 ID');
     }
     return await this.userDb.selectById(userId);
   }
   ```

### 각 기능별 TDD 워크플로우

**1단계**: 테스트 케이스 하나 작성 (RED)
**2단계**: 최소 구현 (GREEN)
**3단계**: 필요시 리팩토링 (REFACTOR)
**4단계**: 다음 테스트 케이스 반복

**chargePoint() 예시:**
```
1. RED:   "충전 시 포인트가 증가한다" 테스트 작성
2. GREEN: 기본 충전 로직 구현
3. REFACTOR: 코드 정리
4. RED:   "0 이하 금액은 예외 발생" 테스트 작성
5. GREEN: 검증 로직 추가
6. REFACTOR: 검증 로직 추출
7. RED:   "충전 시 히스토리 기록" 테스트 작성
8. GREEN: 히스토리 insert 추가
9. REFACTOR: 최종 정리
```

### 단위 테스트 설정 (*.spec.ts)

**위치**: `src/` 디렉토리 내 소스 파일과 함께 (예: `point.service.spec.ts`)

**테스트 모듈 설정:**
```typescript
import { Test, TestingModule } from '@nestjs/testing';

describe('PointService', () => {
  let service: PointService;
  let userDb: UserPointTable;
  let historyDb: PointHistoryTable;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PointService,
        {
          provide: UserPointTable,
          useValue: {
            selectById: jest.fn(),
            insertOrUpdate: jest.fn(),
          },
        },
        {
          provide: PointHistoryTable,
          useValue: {
            insert: jest.fn(),
            selectAllByUserId: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<PointService>(PointService);
    userDb = module.get<UserPointTable>(UserPointTable);
    historyDb = module.get<PointHistoryTable>(PointHistoryTable);
  });

  describe('기능명', () => {
    it('테스트 케이스 설명', async () => {
      // Given-When-Then
    });
  });
});
```

**주요 테스트 패턴:**
- **DB 응답 Mock**: `jest.spyOn(userDb, 'selectById').mockResolvedValue(mockData)`
- **메서드 호출 검증**: `expect(userDb.selectById).toHaveBeenCalledWith(userId)`
- **예외 테스트**: `await expect(service.method()).rejects.toThrow('에러 메시지')`
- **관련 테스트 그룹화**: 각 메서드별로 `describe()` 블록 사용

### E2E 테스트 (*.e2e-spec.ts)

**위치**: `test/` 디렉토리
**목적**: 전체 HTTP 요청/응답 플로우 테스트
**도구**: `supertest` 사용

```typescript
import * as request from 'supertest';

it('/point/:id (GET)', () => {
  return request(app.getHttpServer())
    .get('/point/1')
    .expect(200)
    .expect((res) => {
      expect(res.body.id).toBe(1);
      expect(res.body.point).toBeGreaterThanOrEqual(0);
    });
});
```

### 테스트 실행 명령어

```bash
npm test                           # 모든 테스트 실행
npm test -- point.service.spec.ts  # 특정 테스트 파일 실행
npm run test:watch                 # Watch 모드로 TDD
npm run test:coverage              # 커버리지 리포트
```

### 이 프로젝트의 TDD 규칙

1. ✅ **해야 할 것**: 테스트 먼저, 그 다음 구현
2. ✅ **해야 할 것**: 모든 변경 후 테스트 실행
3. ✅ **해야 할 것**: Mock을 사용하여 테스트 격리
4. ✅ **해야 할 것**: Given-When-Then 구조 사용
5. ✅ **해야 할 것**: 테스트 케이스당 하나만 검증
6. ❌ **하지 말 것**: 테스트 없이 구현 작성
7. ❌ **하지 말 것**: RED 단계 건너뛰기
8. ❌ **하지 말 것**: 테스트 전에 여러 기능 작성

## Important Notes

- Server runs on port 3000 by default
- Validation uses `class-validator` and `class-transformer`
- Database tables return Promises to simulate async operations
- Coverage reports are generated in `coverage/` directory
- SonarQube reporting is configured (jest-sonar-reporter)