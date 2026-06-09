# Развёртывание сервиса HappyEx 2.0

Для развёртывания сервиса `HappyEx 2.0` на целевой машине необходимо выполнить последовательность шагов, описанных ниже. Все команды приведены для операционной системы `Ubuntu 20.04/22.04`.

Предварительными требованиями являются: сервер физический или виртуальный с процессором не ниже `2 ГГц`, `4 ГБ` оперативной памяти (рекомендуется `8 ГБ`), не менее `10 ГБ` свободного дискового пространства. Из программного окружения необходимы: `PostgreSQL` версии `14` или выше, `Python 3` с поддержкой виртуальных окружений, `Node.js` и `npm` для запуска клиентской части, `Git`, а также доступ в Интернет для скачивания зависимостей `pip` и `npm`. Если планируется использовать AI-чат, дополнительно потребуется действующий `Authorization key` для `GigaChat`, а при необходимости и корневой сертификат Минцифры.

На сервере под управлением `Ubuntu` необходимо выполнить действия, указанные в Листинге 2. Затем требуется настроить окружение backend и frontend, как показано в Листинге 3. После этого необходимо создать файл `backend/.env` на основе шаблона `backend/.env.example` и указать в нем параметры подключения к базе данных, а при использовании AI-модуля также заполнить переменные `GIGACHAT_AUTH_KEY`, `GIGACHAT_SCOPE`, `GIGACHAT_MODEL` и при необходимости `GIGACHAT_CA_BUNDLE_FILE`.

После настройки окружения необходимо последовательно выполнить следующие действия:

1. `alembic upgrade head` — применяет миграции и создает структуру базы данных `HappyEx`.
2. `uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload` — запускает backend на `FastAPI`; при первом старте приложение автоматически заполняет базу демонстрационными курсами, блоками, теоретическими материалами, практическими заданиями и вопросами входного теста.
3. `npm run dev -- --host 0.0.0.0 --port 5173` — запускает frontend на `Vite`, после чего пользовательский интерфейс становится доступным через веб-браузер.

После успешного выполнения этих шагов система полностью готова к работе. Пользовательский интерфейс будет доступен по адресу `http://<IP_сервера>:5173`, backend API — по адресу `http://<IP_сервера>:8000`, а Swagger-документация — по адресу `http://<IP_сервера>:8000/docs`.

## Листинг 2. Установка системных пакетов и подготовка PostgreSQL

```bash
sudo apt update
sudo apt install -y postgresql postgresql-contrib python3 python3-venv python3-pip git curl
sudo apt install -y nodejs npm
sudo -u postgres psql -c "CREATE DATABASE platform_ege;"
sudo -u postgres psql -c "CREATE USER happyex_user WITH PASSWORD 'secure_password';"
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE platform_ege TO happyex_user;"
sudo -u postgres psql -d platform_ege -c "GRANT ALL ON SCHEMA public TO happyex_user;"
```

## Листинг 3. Настройка окружения проекта

```bash
git clone <URL_ВАШЕГО_РЕПОЗИТОРИЯ>
cd platform_EGE/backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

После копирования шаблона необходимо открыть файл `backend/.env` и задать как минимум следующие параметры:

```env
DATABASE_URL=postgresql+psycopg://happyex_user:secure_password@localhost:5432/platform_ege
SECRET_KEY=your_secret_key
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
GIGACHAT_AUTH_KEY=
GIGACHAT_SCOPE=GIGACHAT_API_PERS
GIGACHAT_MODEL=GigaChat-2-Pro
GIGACHAT_VERIFY_SSL=true
GIGACHAT_CA_BUNDLE_FILE=
GIGACHAT_IGNORE_ENV_PROXY=true
GIGACHAT_SYSTEM_PROMPT_FILE=app/prompts/tutor_system_prompt.txt
```

Для настройки frontend необходимо установить зависимости:

```bash
cd ../frontend
npm install
```

## Листинг 4. Запуск backend и frontend

```bash
cd ../backend
source .venv/bin/activate
alembic upgrade head
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

В отдельной вкладке терминала:

```bash
cd platform_EGE/frontend
npm run dev -- --host 0.0.0.0 --port 5173
```

## Примечание

Если требуется упростить локальное развёртывание, проект также поддерживает запуск через `Docker Compose`. В этом случае достаточно подготовить файл `backend/.env`, после чего из корня репозитория выполнить команду:

```bash
docker compose up --build
```

При таком варианте backend, frontend и PostgreSQL будут подняты автоматически, а база данных внутри контейнера будет создана и инициализирована без ручного запуска отдельных команд.
