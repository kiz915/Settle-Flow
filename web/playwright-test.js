const { chromium } = require('playwright');

const TARGET_URL = 'http://localhost:3000';

(async () => {
  const browser = await chromium.launch({ headless: false, slowMo: 100 });
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 }
  });
  const page = await context.newPage();

  console.log('🌐 Navigating to', TARGET_URL);
  await page.goto(TARGET_URL, { waitUntil: 'networkidle', timeout: 30000 });

  console.log('📄 Page title:', await page.title());

  // Wait for page to fully render
  await page.waitForTimeout(2000);

  // Debug: dump all links
  const links = await page.locator('a').all();
  console.log('🔗 All links found:', links.length);
  for (const link of links.slice(0, 20)) {
    const href = await link.getAttribute('href');
    const text = await link.textContent();
    console.log(`  - ${href}: "${text}"`);
  }

  // Check buttons
  const buttons = await page.locator('button').all();
  console.log('🔘 All buttons found:', buttons.length);
  for (const btn of buttons.slice(0, 15)) {
    const text = await btn.textContent();
    console.log(`  - Button: "${text}"`);
  }

  // Take screenshot
  await page.screenshot({ path: '/tmp/settleflow-landing.png', fullPage: true });
  console.log('📸 Screenshot saved to /tmp/settleflow-landing.png');

  // Find signup/login links more broadly
  const signupElements = await page.locator('a, button').all();
  for (const el of signupElements) {
    const text = await el.textContent();
    const href = await el.getAttribute('href');
    if (text && (text.toLowerCase().includes('sign') || text.toLowerCase().includes('create') || text.toLowerCase().includes('account'))) {
      console.log('🎯 Found auth element:', text, href);
    }
  }

  // Try to navigate directly to signup
  console.log('🔗 Navigating directly to /auth/signup');
  await page.goto(`${TARGET_URL}/auth/signup`, { waitUntil: 'networkidle' });
  console.log('✅ On signup page:', page.url());

  await page.waitForTimeout(1000);
  await page.screenshot({ path: '/tmp/settleflow-signup.png', fullPage: true });
  console.log('📸 Signup page screenshot saved');

  // Fill signup form
  const orgNameInput = page.locator('input[id="orgName"], input[name="orgName"], input[placeholder*="Organization" i], input[placeholder*="company" i]').first();
  const emailInput = page.locator('input[id="email"], input[name="email"], input[type="email"]').first();
  const passwordInput = page.locator('input[id="password"], input[name="password"], input[type="password"]').first();
  const confirmInput = page.locator('input[id="confirmPassword"], input[name="confirmPassword"]').first();

  if (await orgNameInput.isVisible().catch(() => false)) {
    await orgNameInput.fill('Test Consulting');
    console.log('✏️ Filled org name');
  }
  if (await emailInput.isVisible().catch(() => false)) {
    await emailInput.fill('test@example.com');
    console.log('✏️ Filled email');
  }
  if (await passwordInput.isVisible().catch(() => false)) {
    await passwordInput.fill('password123');
    console.log('✏️ Filled password');
  }
  if (await confirmInput.isVisible().catch(() => false)) {
    await confirmInput.fill('password123');
    console.log('✏️ Filled confirm password');
  }

  await page.screenshot({ path: '/tmp/settleflow-signup-filled.png', fullPage: true });
  console.log('📸 Filled form screenshot saved');

  // Submit signup
  const submitBtn = page.locator('button[type="submit"]').first();
  if (await submitBtn.isVisible().catch(() => false)) {
    await submitBtn.click();
    console.log('📤 Submitted signup form');

    // Wait for redirect or error
    try {
      await page.waitForURL('**/auth/verify-email**', { timeout: 10000 });
      console.log('✅ Redirected to verify email page');
    } catch {
      const errorMsg = await page.locator('[role="alert"], .error, .text-rose-800').first().textContent().catch(() => null);
      if (errorMsg) {
        console.log('⚠️ Signup error:', errorMsg);
      } else {
        console.log('ℹ️ No redirect, checking current page:', page.url());
      }
    }
  }

  await page.screenshot({ path: '/tmp/settleflow-after-signup.png', fullPage: true });
  console.log('📸 After signup screenshot saved');

  await browser.close();
  console.log('✅ Test complete');
})();