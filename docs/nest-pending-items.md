# NestJS Pending Items

현재 NestJS 마이그레이션에서 아직 남아 있는 항목만 따로 모아둔 문서입니다.

## Summary

핵심 파일 매니저 기능은 대부분 포팅되었습니다.

이미 동작하는 범위:

- file list / create / rename / move / copy / delete
- upload
- direct file response
- folder / audio / image metadata
- local preview
- external preview integration
- icon fallback
- `.env` configuration
- validation / exception formatting
- integration tests

남아 있는 항목은 주로 운영 옵션, 호환성, 정리 작업에 가깝습니다.

## Pending Features

### 1. `config.yml` compatibility

상태:

- 아직 미구현

현재는 `.env`와 `.env.local` 기반으로 설정을 읽습니다.
기존 Go 구현처럼 `config.yml`까지 읽게 하지는 않았습니다.

영향:

- 기존 Go 운영 환경에서 `config.yml`만 사용 중이면 Nest 쪽으로 바로 전환하기 어렵습니다.

우선순위:

- 낮음

추천:

- `.env`로 운영할 계획이면 생략 가능
- Go 운영 방식을 그대로 맞춰야 하면 추가 구현 권장

### 2. readonly enforcement

상태:

- 설정값은 존재하지만 실제 쓰기 차단은 미구현

현재 `APP_READONLY`는 설정으로만 남아 있고,
아래 API를 실제로 막지는 않습니다.

- `POST /files/*`
- `PUT /files/*`
- `PUT /files`
- `DELETE /files`
- `POST /upload`

영향:

- 읽기 전용 서버 모드를 운영 정책으로 쓰려면 아직 부족합니다.

우선순위:

- 낮음

추천:

- 실제로 read-only 배포가 필요할 때만 구현

### 3. CORS application

상태:

- `.env`에서 `APP_CORS`는 읽지만 실제 Nest bootstrap에 적용하지 않음

영향:

- 브라우저에서 다른 origin으로 접근해야 하면 제한될 수 있습니다.

우선순위:

- 중간

추천:

- 프론트엔드가 별도 도메인/포트에서 붙는 환경이면 빠르게 반영 권장

### 4. API parity cleanup

상태:

- 핵심 API는 포팅 완료
- 세부 에러 메시지/상태코드/응답 형식은 더 다듬을 수 있음

예:

- 일부 에러 메시지는 Go와 완전히 동일하지 않을 수 있음
- validation 에러는 현재 `{ "error": "..." }`로 통일되어 있음

영향:

- 기존 프론트엔드가 응답 문자열까지 강하게 의존하면 차이가 날 수 있습니다.

우선순위:

- 중간

추천:

- 실제 클라이언트 연결 후 차이를 보고 보정

### 5. Automated test coverage expansion

상태:

- 기본 통합 테스트는 추가됨
- 전체 엔드포인트를 모두 자동 검증하진 않음

현재 있는 테스트 범위:

- configured root listing
- DTO validation
- direct file metadata
- exception formatting

추가하면 좋은 테스트:

- upload / move / copy / delete
- preview cache behavior
- external preview fallback
- metadata extraction for real fixture files

우선순위:

- 중간

추천:

- PR 리뷰와 리팩토링이 잦아질수록 빠르게 확대하는 편이 좋음

## Suggested order

추천 순서:

1. CORS 적용
2. 테스트 범위 확대
3. API parity 보정
4. `config.yml` 호환 여부 최종 결정
5. readonly enforcement 필요 여부 최종 결정

## Decision notes

현재 프로젝트 상황에서는 아래처럼 판단하는 게 현실적입니다.

- `.env` 중심 운영이면 `config.yml` 호환은 나중으로 미뤄도 됨
- read-only 서버 모드가 필요 없으면 `readonly`는 그대로 생략 가능
- 실제 브라우저 프론트엔드가 붙으면 `CORS`는 우선순위가 올라감
