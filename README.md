# Авито — Личный кабинет продавца

Веб-приложение для управления объявлениями со встроенным AI-ассистентом, который генерирует
описания и предлагает рыночную цену. Состоит из двух сервисов:

- **client** — SPA на React 19 + TypeScript (Vite, Ant Design, TanStack Query, Zustand).
- **server** — REST API на Fastify + Zod, in-memory хранилище объявлений.

LLM-функции работают через локальный [Ollama](https://ollama.com/) с моделью `llama3` — без
внешних API и ключей. Запросы стримятся в UI по мере генерации.

## Возможности

- Каталог объявлений с поиском, фильтрами (категория, статус «требует доработок»),
  сортировкой и пагинацией.
- Состояние списка (поиск, фильтры, страница) синхронизируется с URL и сохраняется в
  `localStorage` — ссылки шарятся, обновление страницы не сбрасывает выбор.
- Создание, редактирование и удаление объявлений с динамическими полями характеристик в
  зависимости от категории.
- Автосохранение черновика формы в `localStorage` с восстановлением при возврате.
- Загрузка фотографий с превью и хранением в IndexedDB.
- AI-ассистент: генерация описаний и подсказка цены с потоковым выводом.
- Бейдж «Сгенерировано AI» на описаниях, добавленных ассистентом.
- ErrorBoundary, Skeleton-загрузка, локализация Ant Design на русский.

## Стек технологий

| Слой       | Технологии                                                            |
|------------|-----------------------------------------------------------------------|
| Клиент     | React 19, TypeScript, Vite, Ant Design, TanStack Query, Zustand, Axios |
| Сервер     | Node.js 20+, Fastify 5, Zod 4, TSX                                    |
| AI         | Ollama (llama3) через `/api/generate` со стримингом                    |
| Хранилище  | In-memory (server), localStorage + IndexedDB (client)                  |

## Требования

- Node.js **20+** и npm
- Установленный [Ollama](https://ollama.com/) с моделью `llama3`

## Быстрый старт

```bash
# 1. Установить зависимости (корень + клиент + сервер)
npm install
npm run install:all

# 2. Запустить LLM
ollama pull llama3
ollama serve   # на Windows стартует автоматически как фоновый сервис

# 3. Запустить клиент и сервер в одном терминале
npm run dev
```

Открыть `http://localhost:3000`.

Альтернативно — запуск в отдельных терминалах:

```bash
npm run dev:server   # http://localhost:8080
npm run dev:client   # http://localhost:3000
```

## Скрипты

Команды доступны из корня монорепозитория.

| Скрипт                | Действие                                                  |
|-----------------------|------------------------------------------------------------|
| `npm run dev`         | Запуск клиента и сервера параллельно                       |
| `npm run dev:client`  | Только клиент (Vite dev-server, порт 3000)                 |
| `npm run dev:server`  | Только сервер (Fastify + tsx watch, порт 8080)             |
| `npm run build`       | Production-сборка клиента                                  |
| `npm run typecheck`   | TypeScript-проверка обоих пакетов                          |
| `npm run lint`        | ESLint (клиент)                                            |
| `npm run format`      | Prettier (клиент)                                          |
| `npm run start:server`| Запуск сервера в production-режиме                         |

## Конфигурация

### Сервер

Все опции — через переменные окружения. Полный список — в [server/.env.example](server/.env.example).

| Переменная             | По умолчанию    | Описание                                                |
|------------------------|------------------|---------------------------------------------------------|
| `PORT`                 | `8080`           | Порт HTTP-сервера                                       |
| `HOST`                 | `0.0.0.0`        | Адрес для биндинга                                      |
| `CORS_ORIGIN`          | `*`              | Допустимый Origin для CORS                              |
| `LOG_LEVEL`            | `info` / `warn`  | Уровень pino-логгера                                    |
| `MOCK_LATENCY_MAX_MS`  | `0`              | Искусственная задержка ответов (мс), для отладки UI     |

### Клиент

Vite dev-server проксирует:

- `/api/*` → `http://localhost:8080` (REST API)
- `/ollama/*` → `http://localhost:11434` (Ollama)

Это позволяет избежать CORS и держать URL бэкенда вне кода клиента. При деплое за реверс-прокси
сохраните те же префиксы либо настройте пути под свою инфраструктуру.

## Архитектура

```
avito/
├── client/                       # SPA: React 19 + Vite
│   ├── src/
│   │   ├── api/                  # HTTP-клиенты (items, llm)
│   │   ├── components/           # Layout, AdCard, PhotoUploader, ErrorBoundary
│   │   ├── hooks/                # useItems, useDebounce, useFiltersUrlSync
│   │   ├── pages/                # AdsList, AdView, AdEdit, AdNew
│   │   ├── storage/              # IndexedDB-обёртка для фото
│   │   ├── store/                # Zustand stores (filters + persist)
│   │   └── types/                # Доменные типы
│   └── vite.config.ts
├── server/                       # REST API: Fastify + Zod
│   ├── src/
│   │   ├── validation.ts         # Zod-схемы
│   │   ├── utils.ts              # doesItemNeedRevision
│   │   └── types.ts, constants.ts
│   ├── data/items.json           # Сид-данные
│   ├── server.ts                 # Точка входа
│   └── .env.example
└── package.json                  # Корневые скрипты
```

### Ключевые решения

- **Серверное состояние через TanStack Query** — кеширование, инвалидация по операциям
  записи, отмена запросов через `AbortSignal`, стабильный UI на пагинации
  (`placeholderData: (prev) => prev`).
- **URL + persist для фильтров** — двусторонняя синхронизация Zustand-стора и
  `useSearchParams` плюс `persist`-middleware: глубокие ссылки работают, состояние
  переживает перезагрузку.
- **Стриминг LLM** — `fetch` + `ReadableStream`, парсинг NDJSON-чанков Ollama,
  колбэк `onChunk(textSoFar)` обновляет UI инкрементально.
- **IndexedDB для фото** — `URL.createObjectURL` для превью, реассайн временного
  `itemId` после успешного `POST /items`.
- **Динамические поля характеристик** — при смене категории несовместимые поля
  очищаются автоматически, серверу уходит только валидный для категории `params`.

## API

Базовый URL: `http://localhost:8080`. Все ответы — JSON.

| Метод   | Маршрут           | Описание                                       |
|---------|-------------------|------------------------------------------------|
| GET     | `/items`          | Список с фильтрами/сортировкой/пагинацией      |
| GET     | `/items/:id`      | Получить объявление по id                      |
| POST    | `/items`          | Создать объявление                             |
| PUT     | `/items/:id`      | Обновить объявление                            |
| DELETE  | `/items/:id`      | Удалить объявление                             |

Query-параметры `GET /items`: `q`, `limit`, `skip`, `categories` (CSV),
`needsRevision`, `sortColumn` (`title` \| `createdAt`), `sortDirection` (`asc` \| `desc`).

Тело `POST` / `PUT` — `{ category, title, description?, price, params }`, валидируется
Zod-схемой с дискриминированным юнионом по `category`. Лишние поля в `params` отклоняются.

## Production-сборка клиента

```bash
npm run build              # выводит client/dist
```

`client/dist` — статика, готовая для CDN или nginx. При деплое позаботьтесь о том,
чтобы пути `/api` и `/ollama` шли на соответствующие апстримы (либо смените префиксы
в `client/src/api/*` и `vite.config.ts`).

## Лицензия

UNLICENSED — внутренний проект.
