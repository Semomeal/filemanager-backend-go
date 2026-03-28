# NestJS Runbook

## Install

```sh
npm install
```

## Environment setup

```sh
cp .env.example .env
```

## Development

```sh
npm run start:dev
```

기본적으로 `.env.local`이 있으면 `.env`보다 우선 적용됩니다.

## Production build

```sh
npm run build
npm run start
```

## Environment

- `APP_ROOT`: root directory for file operations
- `APP_PREVIEW`: external preview service URL
- `APP_UPLOADLIMIT`: max upload size in bytes
- `APP_READONLY`: read-only mode flag
- `APP_CORS`: comma-separated allowed origins
- `PORT`: HTTP port for the Nest server

## What is working now

- file list, create, rename, move, copy, delete
- upload
- direct file response
- folder/audio/image metadata
- local image preview and icon fallback

## Not fully finished yet

- external preview service integration validation
- readonly enforcement
- config.yml compatibility
- dedicated automated tests
