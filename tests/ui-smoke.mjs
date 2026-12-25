import {chromium} from 'playwright-core';
import bundled from '@sparticuz/chromium';
import {start} from '../server/app.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const server=await start({env:{DB_FILE:':memory:',JWT_SECRET:'ui-test-only'},port:0});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||await bundled.executablePath(),headless:true,args:process.env.CHROMIUM_PATH?[]:bundled.args});
try{
 const page=await browser.newPage({viewport:{width:1440,height:960}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:'+server.port);
 await page.getByRole('heading',{name:'Welcome back'}).waitFor();
 await page.getByRole('button',{name:/Explore demo/}).waitFor();
 fs.mkdirSync('screenshots',{recursive:true});await page.screenshot({path:'screenshots/login.png',fullPage:true});
 await page.getByRole('button',{name:'Need an account or access?'}).click();
 await page.getByText('Create your own workspace using Create account',{exact:false}).waitFor();
 await page.getByRole('button',{name:'Need an account or access?'}).click();
 await page.getByRole('button',{name:'Create account',exact:true}).click();
 await page.getByRole('heading',{name:'Create your workspace'}).waitFor();
 await page.screenshot({path:'screenshots/signup.png',fullPage:true});
 await page.getByLabel('Full name').fill('Synthetic Owner');
 await page.getByLabel('Email address').fill('owner-ui@example.invalid');
 await page.getByLabel('Password',{exact:true}).fill('Synthetic-ui-password!123');
 await page.getByLabel('Confirm password').fill('wrong-but-long-password');
 await page.getByRole('button',{name:'Create my workspace'}).click();
 await page.getByText('Passwords do not match.').waitFor();
 await page.getByLabel('Confirm password').fill('Synthetic-ui-password!123');
 await page.getByRole('button',{name:'Create my workspace'}).click();
 await page.getByRole('heading',{name:'Start your first project'}).waitFor();
 assert.equal(await page.locator('select[aria-label="Project"] option').count(),0);
 await page.screenshot({path:'screenshots/signup-workspace.png',fullPage:true});
 await page.getByRole('button',{name:'Create your first project'}).click();
 await page.getByLabel('Project name').fill('Synthetic private site');
 await page.getByLabel('Location',{exact:true}).fill('Fictional location');
 await page.getByLabel(/Budget/).fill('50000');
 await page.getByLabel('Start',{exact:true}).fill('2027-01-01');
 await page.getByLabel('End',{exact:true}).fill('2027-05-31');
 await page.getByRole('button',{name:'Create project',exact:true}).click();
 await page.getByText('Saved successfully').waitFor();
 await page.locator('select[aria-label="Project"] option').filter({hasText:'Synthetic private site'}).waitFor({state:'attached'});
 assert.equal(await page.locator('select[aria-label="Project"] option').count(),1);
 await page.getByRole('button',{name:'Sign out'}).click();
 await page.getByLabel('Email address').fill('owner-ui@example.invalid');
 await page.getByLabel('Password',{exact:true}).fill('Synthetic-ui-password!123');
 await page.getByRole('button',{name:'Sign in',exact:true}).click();
 await page.locator('select[aria-label="Project"] option').filter({hasText:'Synthetic private site'}).waitFor({state:'attached'});
 assert.equal(await page.locator('select[aria-label="Project"] option').count(),1);
 await page.getByRole('button',{name:'Sign out'}).click();
 await page.getByRole('button',{name:/Explore demo/}).click();await page.getByLabel('Demo workspace role').selectOption('engineer');await page.getByRole('button',{name:/Use demo credentials/}).click();
 assert.equal(await page.getByLabel('Email address').inputValue(),'engineer@buildtrack.local');
 await page.getByRole('button',{name:'Sign in',exact:true}).click();
 await page.getByRole('heading',{name:'Site overview'}).waitFor();await page.getByRole('button',{name:'Attendance',exact:true}).click();
 await page.getByRole('combobox',{name:'Worker',exact:true}).fill('Arun');await page.getByRole('combobox',{name:'Worker',exact:true}).press('Enter');await page.getByRole('button',{name:'Save record'}).click();await page.getByText('Saved successfully').waitFor();await page.getByRole('cell',{name:'Arun Kumar'}).waitFor();
 await page.getByRole('button',{name:'Direct material purchases',exact:true}).click();await page.getByRole('combobox',{name:'Material',exact:true}).fill('Cement');await page.getByRole('option',{name:/^Cement/}).click();await page.getByLabel('Quantity',{exact:true}).fill('8');await page.getByLabel('Unit price (₹)').fill('350');await page.getByLabel('Vendor / shop').fill('Demo supplier');await page.getByLabel('Receipt reference').fill('PURCHASE-UI-1');await page.getByRole('button',{name:'Save record'}).click();await page.getByText('Saved successfully').waitFor();await page.getByRole('cell',{name:'PURCHASE-UI-1'}).waitFor();
 await page.getByRole('button',{name:'Site overview'}).click();await page.getByText('₹2,800',{exact:true}).first().waitFor();assert.equal(await page.locator('select[aria-label="Project"] option').count(),1);
 await page.getByRole('button',{name:'Sign out'}).click();await page.getByLabel('Email address').fill('admin@buildtrack.local');await page.getByLabel('Password',{exact:true}).fill('BuildTrackDemo!2027');await page.getByRole('button',{name:'Sign in',exact:true}).click();await page.getByRole('button',{name:'Executive dashboard'}).click();await page.locator('.cards').getByText('Whitefield Residential',{exact:true}).waitFor();await page.getByText('Material spend: ₹2,800 · 1 present / 0 absent today',{exact:true}).waitFor();assert.equal(await page.locator('select[aria-label="Project"] option').count(),2);
 fs.mkdirSync('screenshots',{recursive:true});await page.screenshot({path:'screenshots/owner-dashboard.png',fullPage:true});
 await page.getByRole('button',{name:'Site overview'}).click();await page.getByText('Construction risk intelligence').waitFor();await page.screenshot({path:'screenshots/site-overview.png',fullPage:true});
 await page.getByRole('button',{name:'AI site copilot'}).click();
 await page.getByRole('button',{name:'What is the budget and material spend?'}).click();
 await page.getByText('EVIDENCE ONLY',{exact:true}).waitFor();
 await page.getByRole('heading',{name:'Answer',exact:true}).waitFor();
 await page.locator('.copilot-answer').getByText(/Recognized costs/).waitFor();
 assert.ok((await page.locator('.copilot-sources article').count())>0);
 await page.screenshot({path:'screenshots/ai-copilot.png',fullPage:true});
 // Verify the actual material catalog across engineer, manager and finance forms.
 await page.getByRole('button',{name:'Sign out'}).click();
 await page.getByLabel('Email address').fill('engineer@buildtrack.local');await page.getByLabel('Password',{exact:true}).fill('BuildTrackDemo!2027');await page.getByRole('button',{name:'Sign in',exact:true}).click();
 await page.getByRole('button',{name:'Material requests',exact:true}).click();
 await page.getByRole('combobox',{name:'Material',exact:true}).fill('PVC pipe');
 await page.getByRole('option',{name:/^PVC pipe/}).click();
 assert.equal(await page.getByLabel('New material name').inputValue(),'PVC pipe');
 assert.equal(await page.getByLabel('New material unit').inputValue(),'m');
 await page.getByRole('button',{name:'Add to site & select'}).click();
 await page.getByText('Material added to this site catalog.',{exact:true}).waitFor();
 assert.equal(await page.getByRole('combobox',{name:'Material',exact:true}).inputValue(),'PVC pipe');
 await page.getByLabel('Quantity',{exact:true}).fill('10');await page.getByLabel('Reason',{exact:true}).fill('Synthetic piping');await page.getByRole('button',{name:'Save record'}).click();
 await page.getByRole('cell',{name:'PVC pipe (m)',exact:true}).waitFor();
 await page.getByRole('button',{name:'Direct material purchases',exact:true}).click();
 await page.getByRole('combobox',{name:'Material',exact:true}).fill('Bentonite slurry additive');
 await page.getByText(/No matching material found/).waitFor();
 await page.getByRole('button',{name:/Add new material/}).click();
 await page.getByLabel('New material unit').selectOption('__custom');await page.getByLabel('Custom unit').fill('drums');
 await page.screenshot({path:'screenshots/custom-material-form.png',fullPage:true});
 await page.getByRole('button',{name:'Add to site & select'}).click();await page.getByText('Material added to this site catalog.',{exact:true}).waitFor();
 assert.equal(await page.getByRole('combobox',{name:'Material',exact:true}).inputValue(),'Bentonite slurry additive');
 await page.getByLabel('Quantity',{exact:true}).fill('2');await page.getByLabel('Unit price (₹)').fill('500');await page.getByLabel('Vendor / shop').fill('Synthetic supplier');await page.getByLabel('Receipt reference').fill('NEW-CAT-UI');await page.getByRole('button',{name:'Save record'}).click();await page.getByRole('cell',{name:'NEW-CAT-UI'}).waitFor();
 // Search suggestions plus saved site catalog, and no duplicate creation.
 await page.getByRole('combobox',{name:'Material',exact:true}).fill('PVC pipe');
 await page.getByRole('option',{name:/^PVC pipe/}).waitFor();
 await page.screenshot({path:'screenshots/searchable-material-catalog.png',fullPage:true});
 await page.getByRole('button',{name:/Add new material/}).click();await page.getByLabel('New material unit').selectOption('m');await page.getByRole('button',{name:'Add to site & select'}).click();await page.getByText(/Material already exists on this site/).waitFor();await page.getByRole('button',{name:'Cancel',exact:true}).click();
 await page.getByRole('button',{name:'Inventory',exact:true}).click();
 await page.getByRole('cell',{name:'Bentonite slurry additive',exact:true}).waitFor();await page.getByRole('cell',{name:'drums',exact:true}).waitFor();
 await page.getByRole('button',{name:'Sign out'}).click();
 await page.getByLabel('Email address').fill('manager@buildtrack.local');await page.getByLabel('Password',{exact:true}).fill('BuildTrackDemo!2027');await page.getByRole('button',{name:'Sign in',exact:true}).click();
 await page.getByRole('button',{name:'Material requests',exact:true}).click();await page.getByRole('row').filter({hasText:'PVC pipe (m)'}).getByRole('button',{name:'Approve',exact:true}).click();await page.getByText('Saved successfully').waitFor();
 await page.getByRole('button',{name:'Purchase orders',exact:true}).click();await page.getByRole('combobox',{name:'Approved request'}).fill('PVC pipe');await page.getByRole('option',{name:/^PVC pipe/}).click();await page.getByRole('combobox',{name:'Vendor',exact:true}).fill('Demo Materials Supply');await page.getByRole('option',{name:/^Demo Materials Supply/}).click();await page.getByLabel('Unit price (₹)').fill('100');await page.getByRole('button',{name:'Save record'}).click();await page.getByText('Saved successfully').waitFor();
 await page.getByRole('button',{name:'Goods receipts',exact:true}).click();await page.getByRole('combobox',{name:'Purchase order',exact:true}).fill('PVC pipe');await page.getByRole('option',{name:/^PVC pipe/}).click();await page.getByLabel('Received quantity',{exact:true}).fill('10');await page.getByLabel('Delivery reference').fill('GRN-CAT-UI');await page.getByRole('button',{name:'Save record'}).click();await page.getByRole('cell',{name:'GRN-CAT-UI'}).waitFor();
 await page.getByRole('button',{name:'Sign out'}).click();
 await page.getByLabel('Email address').fill('finance@buildtrack.local');await page.getByLabel('Password',{exact:true}).fill('BuildTrackDemo!2027');await page.getByRole('button',{name:'Sign in',exact:true}).click();
 await page.getByRole('button',{name:'Supplier invoices',exact:true}).click();await page.getByRole('combobox',{name:'Purchase order',exact:true}).fill('PVC pipe');await page.getByRole('option',{name:/^PVC pipe/}).click();await page.getByLabel('Invoice quantity',{exact:true}).fill('10');await page.getByLabel('Unit price (₹)').fill('100');await page.getByLabel('Invoice reference').fill('INV-CAT-UI');await page.getByRole('button',{name:'Save record'}).click();await page.getByRole('cell',{name:'INV-CAT-UI'}).waitFor();
 const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 try{
  mobile.on('pageerror',e=>errors.push(e.message));await mobile.goto('http://127.0.0.1:'+server.port);
  await mobile.getByRole('button',{name:/Explore demo/}).waitFor();await mobile.screenshot({path:'screenshots/login-mobile.png',fullPage:true});
  await mobile.getByRole('button',{name:'Create account',exact:true}).click();await mobile.getByRole('heading',{name:'Create your workspace'}).waitFor();await mobile.screenshot({path:'screenshots/signup-mobile.png',fullPage:true});assert.ok(await mobile.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));await mobile.getByRole('button',{name:/Login/}).click();
  assert.ok(await mobile.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
  await mobile.getByLabel('Email address').fill('engineer@buildtrack.local');await mobile.getByLabel('Password',{exact:true}).fill('BuildTrackDemo!2027');await mobile.getByRole('button',{name:'Sign in',exact:true}).click();
  await mobile.getByRole('heading',{name:'Site overview'}).waitFor();await mobile.getByText('Site performance').waitFor();
  assert.ok(await mobile.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));await mobile.screenshot({path:'screenshots/site-mobile.png',fullPage:true});
  await mobile.getByRole('button',{name:'Open navigation'}).click();await mobile.getByRole('button',{name:'Attendance',exact:true}).click();await mobile.getByRole('heading',{name:'Attendance records'}).waitFor();await mobile.getByRole('button',{name:'Open navigation'}).click();await mobile.getByRole('button',{name:'Material requests',exact:true}).click();await mobile.getByRole('combobox',{name:'Material',exact:true}).fill('sand');await mobile.getByRole('option',{name:/M-sand/}).waitFor();assert.ok(await mobile.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));await mobile.getByRole('combobox',{name:'Material',exact:true}).press('Escape');
 }finally{await mobile.close()}
 // Regression: access guidance must match server-capability flags even in non-demo mode.
 for(const allowSignup of [false,true]){
  const accessServer=await start({env:{DB_FILE:':memory:',DEMO_MODE:'false',JWT_SECRET:'x'.repeat(32),OWNER_EMAIL:'access-review@example.invalid',OWNER_PASSWORD:'Synthetic-review-1234',...(allowSignup?{ALLOW_SIGNUP:'true'}:{})},port:0});
  let accessPage;
  try{
   accessPage=await browser.newPage();accessPage.on('pageerror',e=>errors.push(e.message));
   const origin='http://127.0.0.1:'+accessServer.port;
   await accessPage.goto(origin);
   await accessPage.getByRole('heading',{name:'Welcome back'}).waitFor();
   const health=await (await fetch(origin+'/api/health')).json();
   assert.equal(health.signup,allowSignup);
   // Wait for the page's own health request before checking the optional action.
   if(allowSignup)await accessPage.getByRole('button',{name:'Create account',exact:true}).waitFor();
   await accessPage.getByRole('button',{name:'Need an account or access?'}).click();
   const help=accessPage.locator('.access-explainer');
   if(allowSignup)await help.getByText(/Create your own workspace using Create account/).waitFor();
   else {await help.getByText(/Self-registration is disabled/).waitFor();assert.equal(await accessPage.getByRole('button',{name:'Create account',exact:true}).count(),0);assert.ok(!(await help.innerText()).includes('Create account'))}
  }finally{if(accessPage)await accessPage.close();await accessServer.close()}
 }
 assert.deepEqual(errors,[]);console.log('Browser UI smoke passed: redesigned login, demo role selector, registration, password confirmation, empty private workspace, creating a private site and relogin, engineer workflows, owner portfolio, AI copilot, material catalog/custom units/duplicate checks, PO/GRN/invoice material search, mobile navigation, registration-capability help regression, no page errors.');
}finally{await browser.close();await server.close()}
