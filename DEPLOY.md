# Free-Tier Production Deployment Guide — SettleFlow

## 1. Create Your New PostgreSQL Database (Supabase / Neon)
1. Create a new project in your fresh **Supabase** (or **Neon**) account.
2. Copy your PostgreSQL JDBC connection string:
   `jdbc:postgresql://<YOUR_DB_HOST>:5432/postgres?sslmode=require`
3. Run your Spring Boot backend once with `spring.jpa.hibernate.ddl-auto=update` (already enabled in `application-prod.properties`), and Hibernate will automatically create all tables (`invoices`, `thread_messages`, `playbook_settings`, `activity_logs`).

## 2. Deploy Spring Boot Backend (`b2b-ar-copilot/backend`)
1. Push `b2b-ar-copilot` to your new GitHub repository.
2. Create a new Docker Web Service on **Render**, **Koyeb**, or **Railway** pointing to `backend/Dockerfile`.
3. Set environment variables (see `backend/.env.example`):
   - `DATABASE_URL=jdbc:postgresql://<YOUR_DB_HOST>:5432/postgres?sslmode=require`
   - `DB_USER=postgres`
   - `DB_PASS=<your_new_db_password>`
   - `MAIL_ENABLED=true`, `MAIL_HOST=smtp.gmail.com`, `MAIL_PORT=587`, `MAIL_USER=<your_new_gmail>`, `MAIL_PASS=<16_char_app_password>`
   - `settleflow.cors.origins=https://<your-frontend-domain>`

## 3. Deploy Next.js Frontend (`b2b-ar-copilot/web`)
1. Import `b2b-ar-copilot/web` on **Vercel** (or **Railway**).
2. Set `NEXT_PUBLIC_API_URL=https://<your-backend-url>/api/v1`.
3. Deploy — share the live HTTPS URL with pilot clients.
