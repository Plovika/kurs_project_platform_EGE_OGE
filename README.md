# HappyEx 2.0

Полноценная учебная платформа для подготовки к ЕГЭ и ОГЭ на `React + Bulma`, `FastAPI` и `PostgreSQL`.

## Что реализовано

- бесплатная витрина курсов без цен, корзины и оплаты;
- регистрация и вход по `email/password`;
- личный кабинет ученика;
- подключение курсов в один клик;
- входной тест для определения слабых блоков;
- теоретические материалы с отметкой изучения;
- практика с мгновенной автопроверкой;
- сохранение прогресса в PostgreSQL;
- AI-чат через обертку для `GigaChat`.

## Структура

- `frontend` — React + Vite + Bulma
- `backend` — FastAPI + SQLAlchemy 2 + Alembic + PostgreSQL
- `docker-compose.yml` — локальный запуск всего проекта

## Быстрый старт через Docker

1. Скопируйте `backend/.env.example` в `backend/.env`.
2. При необходимости заполните настройки GigaChat.
3. Запустите:

```bash
docker compose up --build
```

Проброс PostgreSQL в Docker уже настроен на `5433:5432`, поэтому он не конфликтует с локальным PostgreSQL на `5432`.
Если вы запускаете `alembic` или backend с хоста, а не внутри контейнера, используйте в `backend/.env` строку `postgresql+psycopg://postgres:postgres@localhost:5433/platform_ege`.

После запуска:

- frontend: [http://localhost:5173](http://localhost:5173)
- backend: [http://localhost:8000](http://localhost:8000)
- swagger: [http://localhost:8000/docs](http://localhost:8000/docs)
- PostgreSQL из Docker: `localhost:5433`

## Локальный запуск без Docker

### Backend

```bash
cd backend
py -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
python -m alembic upgrade head
uvicorn app.main:app --reload
```

`copy .env.example .env` выполняется только один раз. После этого обязательно откройте `backend/.env` и выберите подходящий `DATABASE_URL`:

- локальный PostgreSQL на хосте: `postgresql+psycopg://postgres:ВАШ_ПАРОЛЬ@localhost:5432/platform_ege`
- PostgreSQL из `docker compose` при запуске с хоста: `postgresql+psycopg://postgres:postgres@localhost:5433/platform_ege`

Используйте новую пустую базу данных для этой версии проекта. Если подключить backend к старой базе со старыми таблицами, приложение может падать на ошибках вида `column "tagline" does not exist`.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## GigaChat: куда вставлять токен и промпт

### 1. Ключ авторизации

В файл `backend/.env`:

```env
GIGACHAT_AUTH_KEY=ваш_authorization_key_из_кабинета_gigachat
GIGACHAT_SCOPE=GIGACHAT_API_PERS
GIGACHAT_MODEL=GigaChat-2-Pro
GIGACHAT_VERIFY_SSL=true
GIGACHAT_CA_BUNDLE_FILE=
GIGACHAT_IGNORE_ENV_PROXY=true
GIGACHAT_HISTORY_LIMIT=6
```

`GIGACHAT_AUTH_KEY` — это `Authorization key` из кабинета GigaChat API. Токен доступа вручную вставлять не нужно: по официальной схеме GigaChat сначала получает `access_token` через OAuth, а Python SDK делает это сам.

Если в старом шаблоне у вас уже есть переменная `GIGACHAT_CREDENTIALS`, проект тоже ее поймет, но основной актуальный вариант теперь `GIGACHAT_AUTH_KEY`.

По документации GigaChat на 25 мая 2026:

- `Authorization key` передается для получения `access_token`, срок жизни токена около 30 минут.
- Для обычного доступа физлиц используется `scope=GIGACHAT_API_PERS`.
- Актуальные модели для явного выбора: `GigaChat-2`, `GigaChat-2-Pro`, `GigaChat-2-Max`.

### 2. Системный промпт

Файл:

`backend/app/prompts/tutor_system_prompt.txt`

Именно сюда нужно вставлять или редактировать основной промпт поведения AI-тьютора.

Если захотите вынести промпт в другой файл, задайте путь в `backend/.env`:

```env
GIGACHAT_SYSTEM_PROMPT_FILE=app/prompts/tutor_system_prompt.txt
```

### 3. Сертификаты

Если GigaChat ругается на SSL, укажите путь к сертификату:

```env
GIGACHAT_CA_BUNDLE_FILE=/path/to/russian_trusted_root_ca_pem.crt
```

Документация Sber прямо указывает, что для работы с GigaChat API может понадобиться корневой сертификат Минцифры. Если у вас бизнес-контур или отдельный шлюз, можно дополнительно переопределить адреса:

```env
GIGACHAT_BASE_URL=
GIGACHAT_AUTH_URL=
```

Если в вашей среде выставлены `HTTP_PROXY` или `HTTPS_PROXY`, и это мешает доступу к GigaChat, оставьте:

```env
GIGACHAT_IGNORE_ENV_PROXY=true
```

Тогда backend будет обращаться к GigaChat напрямую, игнорируя proxy-переменные окружения только для этих AI-запросов.

### 4. Что уже подключено в шаблоне

- frontend-виджет `frontend/src/components/AIChatWidget.jsx` отправляет сообщения в backend по `POST /api/ai/ask`;
- backend-маршрут `backend/app/api/routes/ai.py` сохраняет диалог в таблицу `ai_chats`;
- сервис `backend/app/services/ai_service.py` собирает системный промпт, историю чата и контекст курса/блока/материала, после чего отправляет запрос в GigaChat;
- сам промпт лежит в `backend/app/prompts/tutor_system_prompt.txt`, так что вам не нужно менять код, чтобы настроить поведение агента.

## Документация GigaChat

- [Авторизация GigaChat API](https://developers.sber.ru/docs/ru/gigachat/api/reference/rest/gigachat-api)
- [Получение токена доступа](https://developers.sber.ru/docs/ru/gigachat/api/reference/rest/post-token)
- [Выбор модели](https://developers.sber.ru/docs/ru/gigachat/guides/selecting-a-model)
- [Работа с историей чата](https://developers.sber.ru/docs/ru/gigachat/guides/keeping-context)
- [Python SDK GigaChat](https://developers.sber.ru/docs/ru/gigachain/tools/python/gigachat)
- [Сертификаты НУЦ Минцифры](https://developers.sber.ru/docs/ru/gigachat/certificates)

## Демо-контент

В проект автоматически засеиваются 3 курса:

- `Русский язык ЕГЭ`
- `Профильная математика ЕГЭ`
- `Обществознание ОГЭ`

У каждого курса есть блоки, теория, входной тест и практика с пояснениями.

## Примечание

Старые статические файлы в корне репозитория сохранены как ранний прототип и не используются новой full-stack версией приложения.
