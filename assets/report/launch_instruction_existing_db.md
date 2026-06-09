## Инструкция по запуску приложения

При условии, что база данных `PostgreSQL` уже создана и содержит все необходимые учебные данные, пользователю не требуется выполнять дополнительное заполнение системы тестовыми материалами. Для запуска приложения необходимо клонировать репозиторий, настроить подключение backend к существующей базе данных, установить зависимости и последовательно запустить серверную и клиентскую части. Все основные данные приложения, включая курсы, блоки, теоретические материалы, практические задания и результаты пользователей, в этом случае уже хранятся в базе данных.

Предполагается, что на компьютере пользователя уже установлены `Git`, `Python 3`, `Node.js`, `npm` и имеется доступ к рабочему экземпляру `PostgreSQL`.

### Листинг 1. Команды для запуска приложения

```bash
git clone <URL_РЕПОЗИТОРИЯ>
cd platform_EGE/backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

После этого необходимо открыть файл `backend/.env` и указать строку подключения к существующей базе данных:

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

После настройки файла окружения необходимо применить миграции и запустить backend:

```bash
alembic upgrade head
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

Затем в отдельном терминале необходимо запустить клиентскую часть:

```bash
cd ../frontend
npm install
npm run dev -- --host 0.0.0.0 --port 5173
```

После успешного запуска клиентская часть будет доступна по адресу `http://localhost:5173`, а серверная часть и документация `Swagger/OpenAPI` — по адресам `http://localhost:8000` и `http://localhost:8000/docs`.

Если база данных уже содержит учебные данные, демонстрационные курсы повторно загружены не будут, и приложение сразу начнет работать с существующим содержимым базы.
