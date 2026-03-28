SVAR File Manager 백엔드
==================

현재 저장소에는 기존 Go 백엔드와, NestJS 기반 마이그레이션 작업이 함께 들어 있습니다.

- 기존 Go 실행 기준 문서: 아래 내용 참고
- NestJS 마이그레이션 현황: [`docs/nest-migration-structure.md`](./docs/nest-migration-structure.md)
- NestJS 실행 방법: [`docs/nest-runbook.md`](./docs/nest-runbook.md)
- NestJS API 예시 모음: [`docs/nest-api-reference.md`](./docs/nest-api-reference.md)
- NestJS 남은 작업 정리: [`docs/nest-pending-items.md`](./docs/nest-pending-items.md)

### 빌드 방법

```sh
go build
```

### 실행 방법

일반 실행

```sh
./filemanager-backend-go path-to-web-root
```

읽기 전용 모드

```sh
./filemanager-backend-go -readonly path-to-web-root
```

업로드 용량 제한 설정

```sh
./filemanager-backend-go -limit 50000000
```

외부 미리보기 생성기 사용

```sh
./filemanager-backend-go -preview http://localhost:3201/preview path-to-web-root
```

### 다른 설정 방법

- 애플리케이션 폴더의 `config.yml` 사용

```yaml
uploadlimit: 10000000
root: ./
server:
    port: :80
readonly: false
preview: ""
```

- 환경 변수 사용

```sh
APP_ROOT=/files APP_UPLOADLIMIT=300000 filemanager-backend-go
```
