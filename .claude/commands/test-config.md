# Test Configuration Setup

## Description

프로젝트의 테스트 환경을 설정합니다.

## Usage

/test-config

## Instructions

1. Jest 설정 파일 생성/수정
2. 테스트 DB 설정
3. 환경 변수 파일 (.env.test) 생성
4. package.json 스크립트 추가:
   - test: 단위 테스트
   - test:integration: 통합 테스트
   - test:e2e: E2E 테스트
   - test:coverage: 커버리지 리포트
5. 테스트 유틸리티 함수 생성 (test/utils/)

### 4. **개선 제안**

1. **테스트 커버리지 목표 설정**
   - `/test-coverage` 명령어로 커버리지 확인 및 리포트

2. **테스트 데이터 팩토리**
   - `/create-factory [엔티티명]` 명령어로 테스트 데이터 생성 헬퍼 만들기

3. **성능 테스트**
   - `/performance-test [엔드포인트]` 명령어로 부하 테스트

**4. **명령어 형식 통일\*\*\*\*

```

/unit-test [파일경로] [함수명]
/integration-test [도메인명] [--focus=트랜잭션|동시성]
/e2e-test [run|create] [대상]

```
