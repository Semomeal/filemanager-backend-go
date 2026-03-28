# NestJS Migration Structure

## Current status

- `files`: 포팅 및 실동작 검증 완료
- `meta`: 포팅 및 실동작 검증 완료
- `preview`: 로컬 썸네일/아이콘 fallback 기준 포팅 및 검증 완료
- `external preview integration`: 실동작 검증 완료
- `direct`: 포팅 및 실동작 검증 완료
- `.env` configuration: 적용 완료
- integration tests: 추가 완료

## Still pending

- `config.yml` 기반 설정 로딩
- readonly 정책 강제 적용
- 운영용 예외 처리/validation 정리

## Proposed modules

- `src/config`
  - Runtime configuration loading and normalized app settings
- `src/common/storage`
  - Local filesystem abstraction that replaces the Go `wfs` layer
- `src/files`
  - File CRUD, listing, move/copy, upload
- `src/meta`
  - Disk stats, folder stats, EXIF, audio tags
- `src/preview`
  - Preview generation, cached thumbnails, icon fallback

## Migration sequence

1. Implement `StorageService` so the rest of the modules can share one filesystem contract.
2. Port `files` endpoints first because they cover the core product flow.
3. Port `meta` and `preview` after filesystem operations are stable.
4. Add DTO validation, exception filters, and integration tests once endpoints are live.

## Notes

- Keep controllers thin and move filesystem rules into services.
- Treat path normalization and hidden-file filtering as shared storage concerns.
- Preserve the current API shape first; improve the contract only after parity is verified.
- Root directory changes should go through one place, `AppConfigService`, so storage consumers do not need per-module rewiring.

## Endpoint status

- `GET /files`: 완료
- `GET /files/*`: 완료
- `PUT /files/:id` and `PUT /files/*`: 완료
- `PUT /files`: 완료
- `POST /files/:id` and `POST /files/*`: 완료
- `DELETE /files`: 완료
- `POST /upload`: 완료
- `GET /direct`: 완료
- `GET /info`: 완료
- `GET /info/*`: 완료
- `GET /preview`: 완료
- `GET /icons/:size/:name`: 완료
