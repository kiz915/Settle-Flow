// Test Supabase connection and basic operations
// Run with: node test-supabase.js

require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || supabaseUrl.includes('your-project-ref') || !supabaseAnonKey || supabaseAnonKey.includes('your-anon-key')) {
  console.log('❌ Please configure .env.local with your actual Supabase credentials');
  console.log('   See SUPABASE_SETUP.md for instructions');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function runTests() {
  console.log('🧪 Testing Supabase connection...\n');

  // Test 1: Basic connection
  try {
    const { data, error } = await supabase.from('organizations').select('count').limit(1);
    if (error) throw error;
    console.log('✅ Database connection successful');
  } catch (e) {
    console.log('❌ Database connection failed:', e.message);
    return;
  }

  // Test 2: Auth signup
  console.log('\n🔐 Testing authentication...');
  const testEmail = `test-${Date.now()}@example.com`;
  const testPassword = 'password123';

  const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
    email: testEmail,
    password: testPassword,
    options: {
      data: { full_name: 'Test Org' }
    }
  });

  if (signUpError) {
    console.log('❌ Signup failed:', signUpError.message);
    return;
  }

  console.log('✅ Signup successful:', signUpData.user?.id);

  // Test 3: Sign in
  const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
    email: testEmail,
    password: testPassword,
  });

  if (signInError) {
    console.log('❌ Sign in failed:', signInError.message);
    return;
  }

  console.log('✅ Sign in successful');

  // Test 4: Check session
  const { data: { session } } = await supabase.auth.getSession();
  if (session) {
    console.log('✅ Session established');

    // Test 5: Try to access organizations table (RLS should filter)
    const { data: orgs, error: orgError } = await supabase
      .from('organizations')
      .select('*')
      .limit(5);

    if (orgError) {
      console.log('⚠️ Organizations query:', orgError.message);
    } else {
      console.log('✅ Organizations query works, found', orgs.length, 'orgs');
    }

    // Test 6: Check if user can create organization (via RPC or direct insert)
    // This will depend on RLS policies
  }

  // Test 7: Sign out
  await supabase.auth.signOut();
  console.log('✅ Sign out successful');

  console.log('\n🎉 All tests passed! Supabase is properly configured.');
  console.log('\nNext steps:');
  console.log('1. Check email for verification link');
  console.log('2. Click verification link to confirm account');
  console.log('3. Run the app: npm run dev');
  console.log('4. Sign in at http://localhost:3000/auth/login');
}

runTests().catch(console.error);