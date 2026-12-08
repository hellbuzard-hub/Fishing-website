/**
 * End-to-end test for accounts and the admin back office (step 5).
 *
 *   npm run build && PORT=3123 npm start     # in another terminal
 *   npm run test:e2e
 *
 * Covers: login/register (client + server zod validation, open-redirect guard),
 * role gating of /admin and /account, replaying an admin server action without
 * admin rights, product edit/create with cache invalidation, order review and
 * fulfilment, and customer order history.
 *
 * SAFETY: refuses to run unless DATABASE_URL points at localhost. It deletes only
 * rows it created (e2e-* users, the e2e-test-jig product, e2eorder* orders).
 * Needs Playwright with Chromium installed (globally is fine).
 * Restart the server between runs: the in-memory login rate limit (5/min) is
 * shared by every test sign-in.
 */
import { config } from "dotenv";
import { createRequire } from "node:module";
import pg from "pg";

// Playwright isn't a project dependency (it ships its own browsers); use a
// local or global install, e.g. `npm i -g playwright && npx playwright install chromium`.
const { chromium } = createRequire(import.meta.url)("playwright");

config({ path: ".env.local" });
const DB_URL = process.env.DATABASE_URL ?? "";
if (!/@(localhost|127\.0\.0\.1)[:/]/.test(DB_URL)) {
  console.error("Refusing to run: DATABASE_URL must point at a local database.");
  process.exit(1);
}
const B = process.env.TEST_BASE_URL ?? "http://localhost:3123";
const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD;
const client = new pg.Client({ connectionString: DB_URL });
await client.connect();
/** Runs SQL and returns the first column of each row joined with newlines (like psql -At). */
const sql = async (q, params = []) => {
  const r = await client.query({ text: q, values: params, rowMode: "array" });
  return r.rows.map((row) => row.map((v) => (v === null ? "" : String(v))).join("|")).join("\n");
};
const results = [];
const pollAsync = async (fn, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return true; await new Promise((r) => setTimeout(r, 250)); } return false; };
const check = (name, ok, extra = '') => { results.push(`${ok ? 'PASS' : 'FAIL'} ${name} ${extra}`); };

  const browser = await chromium.launch();
  const email = `e2e-${Date.now()}@example.com`;
  const errors = [];
  try {
    // ── anonymous
    const anon = await browser.newPage();
    anon.on('console', (m) => m.type() === 'error' && errors.push('anon: ' + m.text()));
    await anon.goto(B + '/admin');
    check('anon /admin -> login', anon.url().includes('/account/login'), anon.url());
    await anon.goto(B + '/account');
    check('anon /account -> login', anon.url().includes('/account/login'));
    // open redirect attempt
    await anon.goto(B + '/account/login?callbackUrl=https://evil.example/x');
    await anon.waitForLoadState('networkidle'); check('evil callback sanitised', (await anon.locator('input[name=callbackUrl]').last().inputValue()) === '/x');
    // wrong password
    await anon.fill('#f-email', ADMIN_EMAIL);
    await anon.fill('#f-password', 'wrongpassword1');
    await anon.click('button[type=submit]');
    await anon.locator('p[role=alert]').waitFor();
    check('wrong password error', /don't match/.test(await anon.locator('p[role=alert]').innerText()));

    // ── register customer
    const cust = await (await browser.newContext()).newPage();
    cust.on('console', (m) => m.type() === 'error' && errors.push('cust: ' + m.text()));
    await cust.goto(B + '/account/register');
    await cust.fill('#f-name', 'Test <b>Angler</b>');
    await cust.fill('#f-email', email);
    await cust.fill('#f-password', 'short');
    await cust.click('button[type=submit]');
    await cust.locator('#f-password-err').waitFor();
    check('client password validation', (await cust.locator('#f-password-err').innerText()).includes('10'));
    await cust.fill('#f-password', 'GoodPassw0rd!');
    await cust.click('button[type=submit]');
    await cust.waitForURL(B + '/account', { timeout: 15000 });
    await cust.getByText('Order history').waitFor();
    const hi = await cust.locator('h1', { hasText: 'Hi,' }).innerText();
    check('registered + signed in', hi.startsWith('Hi,'), hi);
    check('name sanitised', !hi.includes('<'), hi);
    check('role CUSTOMER in db', await sql(`select role from "User" where email='${email}'`) === 'CUSTOMER');
    // duplicate registration
    const dup = await (await browser.newContext()).newPage();
    await dup.goto(B + '/account/register');
    await dup.fill('#f-name', 'X'); await dup.fill('#f-email', email); await dup.fill('#f-password', 'GoodPassw0rd!');
    await dup.click('button[type=submit]');
    await dup.locator('p[role=alert]').waitFor();
    check('duplicate email handled', /couldn't create/.test(await dup.locator('p[role=alert]').innerText()));
    // customer -> admin forbidden
    const r = await cust.goto(B + '/admin');
    check('customer /admin blocked', r.status() === 403 || cust.url().includes('/account/login'), `${r.status()} ${cust.url()}`);

    // ── admin
    const adminCtx = await browser.newContext({ viewport: { width: 1400, height: 1000 } });
    const admin = await adminCtx.newPage();
    admin.on('console', (m) => m.type() === 'error' && errors.push('admin: ' + m.text()));
    await admin.goto(B + '/admin');
    await admin.fill('#f-email', ADMIN_EMAIL);
    await admin.fill('#f-password', ADMIN_PASSWORD);
    await admin.click('button[type=submit]');
    await admin.waitForURL(B + '/admin', { timeout: 15000 });
    await admin.getByRole('heading', { name: 'Dashboard' }).waitFor();
    check('admin dashboard', true);
    if (process.env.SCREENSHOTS) await admin.screenshot({ path: `${process.env.SCREENSHOTS}/admin-dashboard.png`, fullPage: true });

    // inventory search
    await admin.goto(B + '/admin/products?q=deadlock');
    const rows = await admin.locator('tbody tr').count();
    check('inventory search', rows >= 1, `${rows} rows`);
    await admin.goto(B + '/admin/products');
    if (process.env.SCREENSHOTS) await admin.screenshot({ path: `${process.env.SCREENSHOTS}/admin-products.png`, fullPage: true });

    // edit product price → storefront updates
    const prod = (await sql(`select p.id||'|'||p.slug||'|'||v.sku||'|'||v."priceCents" from "Product" p join "ProductVariant" v on v."productId"=p.id where p.active and v.active order by p.slug, v."priceCents" limit 1`)).split('|');
    const [pid, slug, sku, cents] = prod;
    await fetch(`${B}/products/${slug}`); // warm (see README: cold-start prerender is served once)
    await admin.goto(`${B}/admin/products/${pid}`);
    const skuInput = admin.locator(`input[value="${sku}"]`);
    const rowEl = admin.locator('tbody tr', { has: skuInput }).filter({ visible: true });
    const priceInput = rowEl.locator('input[aria-label$="price"]');
    await priceInput.fill('77.77');
    if (process.env.SCREENSHOTS) await admin.screenshot({ path: `${process.env.SCREENSHOTS}/admin-edit.png`, fullPage: true });
    // capture the server action request so we can replay it as a customer later
    let actionReq;
    admin.on('request', (req) => { if (req.method() === 'POST' && req.headers()['next-action']) actionReq = { url: req.url(), headers: req.headers(), body: req.postData() }; });
    await admin.getByRole('button', { name: 'Save changes' }).filter({ visible: true }).click();
    await admin.waitForURL(/saved=1/, { timeout: 15000 });
    await admin.getByRole('status').waitFor();
    check('product saved', await sql(`select "priceCents" from "ProductVariant" where sku='${sku}'`) === '7777');
    const html = await (await fetch(`${B}/products/${slug}`)).text();
    const html2 = await (await fetch(`${B}/products/${slug}`)).text();
    check('storefront reflects new price (updateTag)', html2.includes('77.77'), `first=${html.includes('77.77')} second=${html2.includes('77.77')}`);

    // validation: bad slug + bad hex
    await admin.fill('input[maxlength="80"]', 'Bad Slug!!');
    await admin.getByRole('button', { name: 'Save changes' }).filter({ visible: true }).click();
    await admin.locator('p[role=alert]').first().waitFor();
    check('client validation on product form', (await admin.locator('p[role=alert]').first().innerText()).includes('fix'));

    // replay admin server action as customer → must not change DB
    if (actionReq) {
      const cookies = await cust.context().cookies();
      const cookie = cookies.map((c) => `${c.name}=${c.value}`).join('; ');
      const tampered = actionReq.body.replace('7777', '1');
      const h = { ...actionReq.headers, cookie };
      delete h['content-length'];
      const res = await fetch(B + '/', { method: 'POST', headers: h, body: tampered, redirect: 'manual' });
      check('customer replay of saveProduct rejected', await sql(`select "priceCents" from "ProductVariant" where sku='${sku}'`) === '7777', `status ${res.status}`);
      const res2 = await fetch(B + '/', { method: 'POST', headers: { ...actionReq.headers, cookie: '' }, body: tampered, redirect: 'manual' });
      check('anon replay of saveProduct rejected', await sql(`select "priceCents" from "ProductVariant" where sku='${sku}'`) === '7777', `status ${res2.status}`);
    } else check('captured action request', false);

    // revert price via admin UI
    await admin.goto(`${B}/admin/products/${pid}`);
    await admin.locator('tbody tr', { has: admin.locator(`input[value="${sku}"]`) }).filter({ visible: true }).locator('input[aria-label$="price"]').fill((cents / 100).toFixed(2));
    await admin.getByRole('button', { name: 'Save changes' }).filter({ visible: true }).click();
    await admin.waitForURL(/saved=1/);
    check('price reverted', await sql(`select "priceCents" from "ProductVariant" where sku='${sku}'`) === cents);

    // create product
    await admin.goto(B + '/admin/products/new');
    await admin.waitForLoadState('networkidle');
    await admin.getByRole('button', { name: 'Create product' }).filter({ visible: true }).click();
    await admin.locator('p[role=alert]').first().waitFor();
    check('empty new product rejected', true);
    await admin.locator('label:has-text("Name") input').first().fill('E2E Test Jig');
    await admin.locator('textarea').first().fill('A test jig created by the end-to-end suite.');
    await admin.getByText('Bass', { exact: true }).filter({ visible: true }).click();
    await admin.getByText('Clear', { exact: true }).filter({ visible: true }).click();
    await admin.getByLabel('Live on storefront').filter({ visible: true }).check();
    await admin.getByLabel('Variant 1 SKU', { exact: true }).fill('E2E-JIG-38');
    await admin.getByLabel('Variant 1 label', { exact: true }).filter({ visible: true }).fill('3/8 oz');
    await admin.getByLabel('Variant 1 price', { exact: true }).filter({ visible: true }).fill('6.49');
    await admin.getByLabel('Variant 1 stock', { exact: true }).filter({ visible: true }).fill('5');
    await admin.getByLabel('Variant 1 color hex', { exact: true }).filter({ visible: true }).fill('#ff6b0f');
    await admin.getByRole('button', { name: 'Create product' }).filter({ visible: true }).click();
    await admin.waitForURL(/\/admin\/products\/[a-z0-9]+\?saved=1/, { timeout: 15000 });
    const newSlug = await sql(`select slug from "Product" where name='E2E Test Jig'`);
    check('product created', newSlug === 'e2e-test-jig', newSlug);
    const pr = await fetch(`${B}/products/e2e-test-jig`);
    check('new product live on storefront', pr.status === 200 && (await pr.text()).includes('E2E Test Jig'));
    const shop = await (await fetch(`${B}/shop?q=E2E`)).text();
    check('new product in shop search', shop.includes('E2E Test Jig'));

    // ── orders: seed a PAID order flagged for review for the customer
    const uid = await sql(`select id from "User" where email='${email}'`);
    const oid = 'e2eorder' + Date.now().toString(36).padEnd(16, '0');
    await sql(`insert into "Order"(id,"userId",email,status,"subtotalCents","shippingCents","taxCents","totalCents","paidAt","needsReview","reviewReason","updatedAt","shippingAddress") values ('${oid}','${uid}','${email}','PAID',1999,699,0,2698,now(),true,'Oversold: E2E-JIG-38', now(), '{"name":"Test Angler","address":{"line1":"1 Lake Rd","city":"Austin","state":"TX","postal_code":"78701","country":"US"}}')`);
    await sql(`insert into "OrderItem"(id,"orderId","productName","variantName",sku,"unitPriceCents",quantity) values ('${oid}i1','${oid}','DeadLock 8','20 lb','X-SKU',1999,1)`);
    await admin.goto(B + '/admin/orders?review=1');
    check('review filter lists order', await admin.getByText(`#${oid.slice(-8).toUpperCase()}`).first().waitFor({ timeout: 8000 }).then(() => true, () => false));
    await admin.goto(`${B}/admin/orders/${oid}`);
    await admin.getByText('1 Lake Rd').filter({ visible: true }).waitFor();
    if (process.env.SCREENSHOTS) await admin.screenshot({ path: `${process.env.SCREENSHOTS}/admin-order.png`, fullPage: true });
    admin.once('dialog', (d) => d.accept());
    await admin.getByRole('button', { name: 'Resolve review' }).filter({ visible: true }).click();
    await admin.getByRole('button', { name: 'Resolve review' }).filter({ visible: true }).waitFor({ state: 'detached', timeout: 10000 });
    check('review resolved', await pollAsync(async () => (await sql(`select "needsReview" from "Order" where id='${oid}'`)) === 'false'));
    await admin.waitForLoadState('networkidle');
    await admin.getByRole('button', { name: 'Mark as shipped' }).filter({ visible: true }).click();
    await admin.getByRole('button', { name: 'Mark as shipped' }).filter({ visible: true }).waitFor({ state: 'detached', timeout: 10000 });
    check('order fulfilled', await pollAsync(async () => (await sql(`select status||'|'||("fulfilledAt" is not null) from "Order" where id='${oid}'`)) === 'FULFILLED|true'));

    // customer sees order history; not other users'
    await cust.goto(B + '/account');
    const card = cust.locator('li', { hasText: `#${oid.slice(-8).toUpperCase()}` }).first();
    check('customer order history', await card.waitFor({ timeout: 8000 }).then(() => true, () => false));
    check('shown as shipped', (await card.innerText()).includes('Shipped'));

    // mobile admin screenshot
    const mob = await adminCtx.newPage();
    await mob.setViewportSize({ width: 390, height: 844 });
    await mob.goto(B + '/admin');
    if (process.env.SCREENSHOTS) await mob.screenshot({ path: `${process.env.SCREENSHOTS}/admin-mobile.png`, fullPage: true });

    // sign out
    await cust.getByRole('button', { name: 'Sign out' }).click();
    await cust.waitForURL(B + '/');
    await cust.goto(B + '/account');
    check('signed out', cust.url().includes('/account/login'));

    // cleanup
    await sql(`delete from "Order" where id='${oid}'`);
    await sql(`delete from "Product" where slug='e2e-test-jig'`);
    await sql(`delete from "User" where email='${email}'`);
  } catch (e) {
    results.push('ERROR ' + e.message.split('\n')[0]);
  } finally {
    try { await sql(`delete from "Order" where id like 'e2eorder%'`); await sql(`delete from "Product" where slug='e2e-test-jig'`); await sql(`delete from "User" where email like 'e2e-%@example.com'`); } catch {}
    await browser.close();
    console.log(results.join('\n'));
    console.log('console errors:', errors.length ? errors.slice(0, 8).join('\n') : 'none');
    await client.end();
    const failed = results.filter((r) => !r.startsWith('PASS')).length;
    console.log(`\n${results.length - failed} passed, ${failed} failed`);
    process.exitCode = failed || errors.length ? 1 : 0;
  }
