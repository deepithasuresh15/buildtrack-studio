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
 await page.getByText('Public registration is disabled.',{exact:false}).waitFor();
 await page.getByRole('button',{name:'Need an account or access?'}).click();
 await page.getByRole('button',{name:/Explore demo/}).click();await page.getByLabel('Demo workspace role').selectOption('engineer');await page.getByRole('button',{name:/Use demo credentials/}).click();
 assert.equal(await page.getByLabel('Email address').inputValue(),'engineer@buildtrack.local');
 await page.getByRole('button',{name:'Sign in',exact:true}).click();
 await page.getByRole('heading',{name:'Site overview'}).waitFor();await page.getByRole('button',{name:'Attendance',exact:true}).click();
 await page.getByLabel('Worker',{exact:true}).selectOption('worker-demo');await page.getByRole('button',{name:'Save record'}).click();await page.getByText('Saved successfully').waitFor();await page.getByRole('cell',{name:'Arun Kumar'}).waitFor();
 await page.getByRole('button',{name:'Direct material purchases',exact:true}).click();await page.getByLabel('Material',{exact:true}).selectOption('mat-cement');await page.getByLabel('Quantity',{exact:true}).fill('8');await page.getByLabel('Unit price (₹)').fill('350');await page.getByLabel('Vendor / shop').fill('Demo supplier');await page.getByLabel('Receipt reference').fill('PURCHASE-UI-1');await page.getByRole('button',{name:'Save record'}).click();await page.getByText('Saved successfully').waitFor();await page.getByRole('cell',{name:'PURCHASE-UI-1'}).waitFor();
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
 const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 try{
  mobile.on('pageerror',e=>errors.push(e.message));await mobile.goto('http://127.0.0.1:'+server.port);
  await mobile.getByRole('button',{name:/Explore demo/}).waitFor();await mobile.screenshot({path:'screenshots/login-mobile.png',fullPage:true});
  assert.ok(await mobile.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
  await mobile.getByLabel('Email address').fill('engineer@buildtrack.local');await mobile.getByLabel('Password',{exact:true}).fill('BuildTrackDemo!2027');await mobile.getByRole('button',{name:'Sign in',exact:true}).click();
  await mobile.getByRole('heading',{name:'Site overview'}).waitFor();await mobile.getByText('Site performance').waitFor();
  assert.ok(await mobile.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));await mobile.screenshot({path:'screenshots/site-mobile.png',fullPage:true});
  await mobile.getByRole('button',{name:'Open navigation'}).click();await mobile.getByRole('button',{name:'Attendance',exact:true}).click();await mobile.getByRole('heading',{name:'Attendance records'}).waitFor();
 }finally{await mobile.close()}
 assert.deepEqual(errors,[]);console.log('Browser UI smoke passed: redesigned login, demo role selector, account access guidance, engineer workflows, owner portfolio, AI copilot, mobile navigation, no page errors.');
}finally{await browser.close();await server.close()}
