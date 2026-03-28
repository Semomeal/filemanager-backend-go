# NestJS API Reference

현재 NestJS 마이그레이션 기준으로 제공되는 주요 API와 예시입니다.

## Base URL

기본 개발 서버 주소:

```txt
http://localhost:3200
```

`.env` 또는 `.env.local`에서 `PORT`를 바꾸면 주소도 함께 바뀝니다.

## Files API

### `GET /files`

루트 디렉토리 목록 조회

```bash
curl http://localhost:3200/files
```

예시 응답:

```json
[
  {
    "id": "/assets",
    "name": "assets",
    "type": "folder",
    "date": "2026-03-28 12:00:00",
    "count": 3,
    "lazy": true
  }
]
```

### `GET /files/*`

특정 경로 목록 조회

```bash
curl "http://localhost:3200/files/assets"
curl "http://localhost:3200/files/assets/images"
```

검색 예시:

```bash
curl "http://localhost:3200/files?text=photo"
curl "http://localhost:3200/files/assets?text=logo"
```

### `POST /files/*`

파일 또는 폴더 생성

폴더 생성:

```bash
curl -X POST http://localhost:3200/files/assets \
  -H "Content-Type: application/json" \
  -d '{"name":"uploads","type":"folder"}'
```

파일 생성:

```bash
curl -X POST http://localhost:3200/files/assets \
  -H "Content-Type: application/json" \
  -d '{"name":"empty.txt","type":"file"}'
```

예시 응답:

```json
{
  "result": {
    "id": "/assets/uploads",
    "name": "uploads"
  }
}
```

### `PUT /files/*`

단일 항목 이름 변경

```bash
curl -X PUT http://localhost:3200/files/assets/old-name.txt \
  -H "Content-Type: application/json" \
  -d '{"operation":"rename","name":"new-name.txt"}'
```

예시 응답:

```json
{
  "result": {
    "id": "/assets/new-name.txt",
    "name": "new-name.txt"
  }
}
```

### `PUT /files`

복수 항목 이동

```bash
curl -X PUT http://localhost:3200/files \
  -H "Content-Type: application/json" \
  -d '{"operation":"move","target":"/archive","ids":["/assets/a.txt","/assets/b.txt"]}'
```

복수 항목 복사

```bash
curl -X PUT http://localhost:3200/files \
  -H "Content-Type: application/json" \
  -d '{"operation":"copy","target":"/backup","ids":["/assets/images"]}'
```

예시 응답:

```json
{
  "result": [
    {
      "id": "/archive/a.txt",
      "name": "a.txt"
    }
  ]
}
```

### `DELETE /files`

복수 항목 삭제

```bash
curl -X DELETE http://localhost:3200/files \
  -H "Content-Type: application/json" \
  -d '{"ids":["/assets/temp.txt","/assets/old-folder"]}'
```

예시 응답:

```json
{}
```

### `POST /upload`

파일 업로드

```bash
curl -X POST "http://localhost:3200/upload?id=/assets" \
  -F "file=@./sample.txt"
```

중첩 경로 업로드:

```bash
curl -X POST "http://localhost:3200/upload?id=/assets" \
  -F "file=@./sample.txt" \
  -F "name=nested/sample.txt"
```

예시 응답:

```json
{
  "result": {
    "id": "/assets/nested/sample.txt",
    "name": "sample.txt"
  }
}
```

## Direct File Response

### `GET /direct`

인라인 응답:

```bash
curl -I "http://localhost:3200/direct?id=/assets/readme.txt"
```

다운로드 응답:

```bash
curl -I "http://localhost:3200/direct?id=/assets/readme.txt&download=1"
```

동작:

- `download` 쿼리가 없으면 `Content-Disposition: inline`
- `download` 쿼리가 있으면 `Content-Disposition: attachment`

## Meta API

### `GET /info`

디스크 통계 조회

```bash
curl http://localhost:3200/info
```

예시 응답:

```json
{
  "used": 97890004992,
  "free": 147217190912,
  "total": 245107195904
}
```

### `GET /info/*`

폴더 메타:

```bash
curl http://localhost:3200/info/assets
```

예시 응답:

```json
{
  "size": 15,
  "count": 2
}
```

오디오 메타:

```bash
curl http://localhost:3200/info/assets/track.mp3
```

예시 응답:

```json
{
  "title": "Sample Title",
  "artist": "Sample Artist",
  "album": "Sample Album",
  "year": "2024",
  "genre": "Sample Genre"
}
```

이미지 EXIF:

```bash
curl http://localhost:3200/info/assets/photo.jpg
```

예시 응답:

```json
{
  "ImageDescription": "Sample image metadata",
  "Make": "OpenAI Camera",
  "Model": "Model 54"
}
```

## Preview API

### `GET /preview`

로컬 썸네일 또는 외부 preview 서비스 결과를 반환합니다.

```bash
curl -I "http://localhost:3200/preview?id=/assets/photo.jpg&width=64&height=64"
```

동작:

- 이미지 파일이면 썸네일 생성
- 이미지가 아니면 아이콘 fallback
- `APP_PREVIEW`가 설정되면 외부 preview 서비스 호출
- 결과는 `.preview/` 폴더에 캐시

### `GET /icons/:size/:name`

아이콘 직접 조회

```bash
curl -I http://localhost:3200/icons/big/jpg.svg
curl -I http://localhost:3200/icons/small/pdf.svg
```

## Configuration

현재 NestJS 기준 주요 환경 변수:

```env
APP_ROOT=./demodata
APP_PREVIEW=
APP_UPLOADLIMIT=10000000
APP_READONLY=false
APP_CORS=
PORT=3200
```

설정 파일 관련 문서:

- 실행 방법: [`docs/nest-runbook.md`](./nest-runbook.md)
- 마이그레이션 현황: [`docs/nest-migration-structure.md`](./nest-migration-structure.md)
