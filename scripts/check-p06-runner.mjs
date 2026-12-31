#!/usr/bin/env node
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';

const base = 'http://127.0.0.1:4173';
const server = spawn('npm', ['run', 'preview', '--', '--host', '127.0.0.1', '--port', '4173', '--strictPort'], {
  stdio: 'ignore',
  env: process.env,
});

async function waitForServer() {
  for (let i = 0; i < 40; i += 1) {
    try {
      const response = await fetch(base);
      if (response.ok) return;
    } catch {}
    await delay(500);
  }
  throw new Error('Vite preview did not become ready on port 4173.');
}

async function checkViewport(viewport) {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();
    await page.goto(`${base}/?door=dec-add&stage=guided`, { waitUntil: 'networkidle' });
    await page.locator('[data-active-question="true"]').waitFor();

    assert.equal(await page.locator('[data-active-question="true"]').count(), 1, 'one active question is visible');
    const hint = page.getByTestId('hint-ladder');
    assert.equal(await hint.count(), 1, 'verified math lesson exposes one hint disclosure');
    assert.equal(await hint.evaluate((node) => node.open), false, 'hint ladder starts closed');
    assert.equal(await hint.locator('.ck-hint-list').count(), 0, 'hint content is not rendered before the learner asks');
    assert.equal(await hint.locator('summary').innerText(), 'Need a hint? Show the hint ladder');

    await hint.locator('summary').click();
    assert.equal(await hint.evaluate((node) => node.open), true, 'learner can open the hint ladder');
    await hint.locator('.ck-hint-list').waitFor({ state: 'visible' });
    const hintText = await hint.innerText();
    for (const label of ['Clue', 'First step', 'Parallel example']) {
      assert.ok(hintText.includes(label), `hint ladder includes ${label}`);
    }
    assert.equal(await page.locator('[data-active-question="true"]').count(), 1, 'opening a hint does not add another question');

    const axe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    assert.deepEqual(axe.violations, [], `axe violations at ${viewport.width}x${viewport.height}`);

    await page.goto(`${base}/?door=blueprint&stage=guided`, { waitUntil: 'networkidle' });
    assert.equal(await page.locator('[data-active-question="true"]').count(), 1, 'job runner shows one active sample question');
    assert.equal(await page.getByTestId('hint-ladder').count(), 0, 'unverified sample lesson receives no method hints');
    assert.ok((await page.locator('body').innerText()).includes('UNVERIFIED'));

    await page.goto(`${base}/?door=manufacturing&stage=guided&step=2`, { waitUntil: 'networkidle' });
    await page.getByTestId('do-math').click();
    await page.getByTestId('jump-banner').waitFor();
    assert.equal(await page.locator('[data-stage-tab]').count(), 0, 'job help cannot switch into a possibly matching worked twin');
    await page.getByRole('button', { name: 'Return to saved job' }).click();
    assert.equal(await page.getByTestId('do-math').count(), 1, 'return restores the exact job step');

    await page.goto(base, { waitUntil: 'networkidle' });
    const notebook=page.getByRole('region',{name:'Hourly math notebook'});
    await notebook.getByLabel('Skill').selectOption('10');
    await notebook.getByRole('button',{name:'Teach Me — full screen'}).click();
    const teach=page.getByRole('dialog',{name:'Full screen math teaching'});
    assert.match(await teach.locator('.nb-full-header').innerText(), /Step 1 of/);
    const bounds=await teach.boundingBox();
    assert.ok(bounds.width>=viewport.width-1&&bounds.height>=viewport.height-1,'full-screen modal fills the viewport');
    await teach.getByRole('button',{name:'Next step',exact:true}).click();
    assert.match(await teach.locator('.nb-full-header').innerText(), /Step 2 of/);
    await teach.getByRole('button',{name:'Reference',exact:true}).click();
    const reference=page.getByRole('dialog',{name:'Math open-book reference'});
    await reference.getByRole('button',{name:'Open sample blueprint'}).click();
    await reference.getByTestId('blueprint-drawer').waitFor();
    await reference.getByRole('button',{name:'Close reference'}).click();
    assert.match(await teach.locator('.nb-full-header').innerText(), /Step 2 of/,'reference does not change the lesson');
    await page.reload();
    assert.match(await teach.locator('.nb-full-header').innerText(), /Step 2 of/, 'teaching screen and step survive a reload');
    const fullAxe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
    assert.deepEqual(fullAxe.violations,[],'fullscreen math teaching accessibility');
    await teach.getByRole('button',{name:'Exit teaching'}).click();
    await notebook.getByRole('button',{name:'Guided',exact:true}).click();
    await notebook.locator('.nb-checkpoints summary').click();
    const intermediate=notebook.locator('#nb-intermediate');
    await intermediate.fill('9999');
    await notebook.getByRole('button',{name:'Check this step'}).click();
    assert.match(await notebook.getByRole('status').innerText(), /This step needs another look/);
    assert.match(await notebook.getByRole('status').innerText(), /Parallel rule/);
    await notebook.getByRole('button',{name:'Skip action'}).click();
    assert.equal(await intermediate.inputValue(),'');
    await notebook.locator('.nb-checkpoints summary').click();
    const question=await notebook.locator('article h3').innerText();
    const [removed,start]=question.match(/\d+\.\d+/g).map(Number);
    const field=notebook.getByLabel('Your answer (in)');
    await field.fill('9999');
    await notebook.getByRole('button',{name:'Check answer',exact:true}).click();
    assert.match(await notebook.getByRole('status').innerText(), /does not match/);
    await field.fill((start-removed).toFixed(3));
    await notebook.getByRole('button',{name:'Check answer',exact:true}).click();
    assert.match(await notebook.getByRole('status').innerText(), /value matches/);
    await page.reload();
    assert.equal(await field.inputValue(),(start-removed).toFixed(3));
    await notebook.getByRole('button',{name:'Next problem',exact:true}).click();
    assert.equal(await field.inputValue(),'');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth), 'math notebook must not scroll horizontally');

    await page.goto(`${base}/?view=topics&topic=sub-decimals`, {waitUntil:'networkidle'});
    await page.getByTestId('math-topic-practice').waitFor();
    assert.equal(await page.getByRole('region',{name:'Hourly math notebook'}).getByLabel('Skill').inputValue(),'10');
    assert.match(await page.getByTestId('math-topic-practice').innerText(), /book-specific procedure is still unverified/);



  } finally {
    await browser.close();
  }
}

try {
  await waitForServer();
  await checkViewport({ width: 1280, height: 800 });
  await checkViewport({ width: 390, height: 844 });
  process.stdout.write('OK P06 lesson runner: one active question, closed-on-load hint ladder, unverified lessons get no method hints, axe WCAG 2.2 AA at desktop and phone sizes.\\n');
} finally {
  server.kill('SIGTERM');
}
