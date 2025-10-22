# E2E Test Runner & Generator

## Description

엔드투엔드 테스트를 실행하거나 생성합니다.

## Usage

- 실행: `/e2e-test run`
- 생성: `/e2e-test create [기능명]`
- 특정 테스트 실행: `/e2e-test run [파일명]`

## Instructions

### 테스트 실행 시:

1. 테스트 환경 설정 확인
2. 테스트 DB 초기화
3. `npm run test:e2e` 실행
4. 테스트 결과 분석 및 리포트

### 테스트 생성 시:

1. API 엔드포인트 전체 플로우 테스트 작성
2. 다음 요소 포함:
   - **인증/인가 테스트**
   - **CRUD 작업 전체 플로우**
   - **에러 응답 검증** (400, 401, 403, 404, 500 등)
   - **요청/응답 데이터 검증**
   - **비즈니스 로직 플로우**
3. Supertest 사용
4. 실제 HTTP 요청/응답 테스트
5. 테스트 격리 (독립적 실행 가능)
6. 테스트 데이터 시딩 및 정리

## Example

/e2e-test run
/e2e-test create user-auth
/e2e-test run auth.e2e-spec.ts

## Output Format

- 파일 위치: `test/e2e/[기능명].e2e-spec.ts`
- 설정 파일: `test/jest-e2e.json`

## Prerequisites

- 테스트 DB 설정
- 환경 변수 설정 (.env.test)
- 테스트용 시드 데이터
