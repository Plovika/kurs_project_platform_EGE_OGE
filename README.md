# HappyEx 


## Что реализовано

- бесплатная витрина курсов без цен, корзины и оплаты;
- регистрация и вход ;
- личный кабинет ученика;
- подключение курсов в один клик;
- входной тест для определения слабых блоков;
- теоретические материалы с отметкой изучения;
- практика с мгновенной автопроверкой;
- сохранение прогресса в PostgreSQL;
- AI-чат через обертку для `GigaChat`.


## Запуск 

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

`copy .env.example .env` выполняется только один раз. 


### Frontend

```bash
cd frontend
npm install
npm run dev
```
