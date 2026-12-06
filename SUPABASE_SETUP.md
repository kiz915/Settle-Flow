# Supabase Setup & Migration Guide

## 1. Create Supabase Project

1. Go to [supabase.com](https://supabase.com) and sign in
2. Click **"New Project"**
3. Choose organization, name your project (e.g., `settleflow`), set a database password
4. Select region closest to your users
5. Wait for project to provision (~2 minutes)

## 2. Get API Keys

1. In your project dashboard, go to **Settings → API**
2. Copy these values:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public** key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **publishable** key → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (same as anon for client-side)
   - **service_role** key (keep secret!) → `SUPABASE_SERVICE_ROLE_KEY`

## 3. Configure Environment

Edit `web/.env.local` with your actual values:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
# SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...  # For admin scripts only
```

## 4. Run Database Migrations

### Option A: Via Supabase Dashboard (Easiest)
1. Go to **SQL Editor** in Supabase Dashboard
2. Click **"New Query"**
3. Copy the entire contents of `supabase/migrations/001_initial_schema.sql`
4. Paste and click **"Run"**
5. Verify all tables created in **Table Editor**

### Option B: Via Supabase CLI (Recommended for CI/CD)
```bash
# Install Supabase CLI
npm install -g supabase

# Login
supabase login

# Link to your project
supabase link --project-ref your-project-ref

# Run migrations
supabase db push
```

### Option C: Via psql (Direct PostgreSQL)
```bash
# Get connection string from Settings → Database
psql "postgresql://postgres:[password]@db.[project-ref].supabase.co:5432/postgres" -f supabase/migrations/001_initial_schema.sql
```

## 5. Configure Auth Settings

In **Authentication → Settings**:

1. **Site URL**: `http://localhost:3000` (dev) / `https://yourdomain.com` (prod)
2. **Redirect URLs**: Add:
   - `http://localhost:3000/auth/callback`
   - `http://localhost:3000/**`
3. **Email Auth**: Enable "Email" provider
4. **Email Templates** (optional): Customize signup/login emails

## 6. Enable Realtime (for live updates)

In **Database → Replication**:
1. Enable replication for tables you want realtime updates on:
   - `invoices`
   - `blockers`
   - `tasks`
   - `approvals`
   - `payments`

## 7. Configure Storage (for document uploads)

In **Storage**:
1. Create bucket: `vendor-documents` (private)
2. Create bucket: `invoice-files` (private)
3. Set RLS policies on buckets

## 8. Test the Integration

```bash
cd web
npm run dev
```

1. Open `http://localhost:3000`
2. Click "Sign in" → "Create account"
3. Fill signup form - should create org in Supabase
4. Check Supabase Dashboard → **Table Editor → organizations** - should see your org
5. Check **Table Editor → organization_members** - should see you as owner

## 9. Verify RLS Works

1. Create a second test user (different email)
2. Sign up - should create a SECOND organization
3. Verify each user only sees their own org's data:
   - Go to `/app` as user 1
   - Check invoices/clients - should only see org 1 data
   - Sign out, sign in as user 2
   - Should see org 2 data only

## 10. Production Checklist

- [ ] Update `NEXT_PUBLIC_APP_URL` to production domain
- [ ] Add production redirect URLs in Auth settings
- [ ] Enable MFA in Auth settings
- [ ] Set up custom SMTP for auth emails
- [ ] Configure backup schedule in Database settings
- [ ] Set up monitoring/alerts
- [ ] Run `supabase db push` in CI/CD pipeline

## Troubleshooting

### "Invalid API key" errors
- Verify keys are copied correctly (no extra spaces)
- Ensure using `anon` key for client, `service_role` for server-only

### RLS not working
- Check policies are enabled: `ALTER TABLE ... ENABLE ROW LEVEL SECURITY`
- Verify `auth.uid()` returns correct user ID
- Test with `SELECT auth.uid()` in SQL Editor

### Migrations fail
- Run statements individually in SQL Editor to find which fails
- Check for existing tables/extensions that conflict
- Ensure `uuid-ossp` and `pgcrypto` extensions exist

### Realtime not working
- Verify publication includes your tables: `SELECT * FROM supabase_realtime.tables`
- Check WebSocket connection in browser DevTools

---

## Quick Test Script

After setup, run this to verify everything works:

```bash
cd web
node -e "
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

async function test() {
  // Test auth
  const { data, error } = await supabase.auth.signUp({
    email: 'test-' + Date.now() + '@example.com',
    password: 'password123'
  });
  console.log('Auth test:', error ? 'FAIL: ' + error.message : 'PASS');

  // Test org creation (after email confirmation)
  // ...
}
test();
"
```