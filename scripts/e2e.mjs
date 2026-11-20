// End-to-end run of codbom in headless Chrome over the DevTools protocol.
// Start the dev server first (npm run dev -- --port 5173 --host 127.0.0.1), then: npm run e2e
// Screenshots, report.txt and console.txt land in .e2e-out (or the folder given as argument).
// Env: CHROME_PATH to pick the browser, E2E_URL to point at another server.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const OUT = resolve(process.argv[2] ?? '.e2e-out');
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const CHROME =
  process.env.CHROME_PATH ??
  [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
  ].find((p) => existsSync(p));
if (!CHROME) throw new Error('No Chrome found; set CHROME_PATH');
const PORT = 9227;
const URL_BASE = process.env.E2E_URL ?? 'http://127.0.0.1:5173/';
let failures = 0;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const report = [];
const log = (...a) => {
  const line = a.join(' ');
  report.push(line);
  console.log(line);
};

const chrome = spawn(
  CHROME,
  [
    '--headless=new',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${OUT}/profile`,
    '--window-size=1440,900',
    '--no-first-run',
    '--no-default-browser-check',
    '--autoplay-policy=no-user-gesture-required',
    'about:blank',
  ],
  { stdio: 'ignore' },
);

let ws;
let nextId = 0;
const pending = new Map();
const consoleMsgs = [];

async function connect() {
  for (let i = 0; i < 60; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) {
        ws = new WebSocket(page.webSocketDebuggerUrl);
        await new Promise((r) => ws.addEventListener('open', r));
        ws.addEventListener('message', (ev) => {
          const msg = JSON.parse(ev.data);
          if (msg.id && pending.has(msg.id)) {
            pending.get(msg.id)(msg);
            pending.delete(msg.id);
          } else if (msg.method === 'Runtime.consoleAPICalled') {
            consoleMsgs.push(`${msg.params.type}: ${msg.params.args.map((a) => a.value ?? a.description).join(' ')}`);
          } else if (msg.method === 'Runtime.exceptionThrown') {
            consoleMsgs.push(`EXCEPTION: ${msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text}`);
          } else if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') {
            consoleMsgs.push(`LOG ERROR: ${msg.params.entry.text} ${msg.params.entry.url ?? ''}`);
          }
        });
        return;
      }
    } catch {}
    await sleep(250);
  }
  throw new Error('Chrome did not start');
}

function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++nextId;
    pending.set(id, (m) => (m.error ? reject(new Error(`${method}: ${m.error.message}`)) : resolve(m.result)));
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function evaluate(expression) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(`eval failed: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
  return r.result.value;
}

async function shot(name) {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(`${OUT}/${name}.png`, Buffer.from(r.data, 'base64'));
  log(`  [shot] ${name}.png`);
}

async function key(k) {
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, text: k, unmodifiedText: k });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k });
}

async function special(k, keyCode) {
  await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: k, code: k, windowsVirtualKeyCode: keyCode });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code: k, windowsVirtualKeyCode: keyCode });
}

const click = (selector) => evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
const mode = () => evaluate('__codbom.mode');

function check(label, ok, detail = '') {
  if (!ok) failures++;
  log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? `  (${detail})` : ''}`);
}

const STATE = `(() => { const a = __codbom; const g = a.game;
  if (!g) return { mode: a.mode };
  return { mode: a.mode, buffer: g.typing.buffer, filled: g.filled.size, total: g.total, hull: g.hull, wrong: g.wrong,
           targets: g.targets.map(t => ({ text: t.text, y: t.y, t: t.t })) }; })()`;

/** Plays the current level by typing the lowest matching target, like a player would. */
async function play({ midShot, maxSeconds = 150 } = {}) {
  const start = Date.now();
  let tookMid = false;
  while (Date.now() - start < maxSeconds * 1000) {
    const st = await evaluate(STATE);
    if (st.mode !== 'play') return st;
    if (midShot && !tookMid && st.filled >= 1 && st.buffer.length >= 3) {
      await shot(midShot);
      tookMid = true;
    }
    const cands = st.buffer ? st.targets.filter((t) => t.text.startsWith(st.buffer)) : st.targets;
    if (cands.length === 0) {
      await sleep(100);
      continue;
    }
    const aim = cands.reduce((a, b) => (b.y > a.y ? b : a));
    await key(aim.text[st.buffer.length]);
    await sleep(40);
  }
  throw new Error('play timed out');
}

try {
  await connect();
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: `${URL_BASE}?unlock=all` });
  await sleep(2500);

  log('== Menu');
  await shot('01-menu');
  check('menu renders the codbom logo', await evaluate(`document.querySelector('.logo')?.textContent === 'codbom'`));

  await click('[data-action=start]');
  await sleep(300);
  await shot('02-sections');
  check('three section tiles', (await evaluate(`document.querySelectorAll('.grid.sections .tile').length`)) === 3);

  await click('[data-action=pick-0]');
  await sleep(300);
  await shot('03-levels');
  check('five HTML levels', (await evaluate(`document.querySelectorAll('.grid.levels .tile').length`)) === 5);

  log('== HTML level 1');
  await click('[data-action=pick-0]');
  await sleep(500);
  await shot('04-intro');
  check('intro shows blank slots in the editor', (await evaluate(`document.querySelectorAll('#code .blank').length`)) === 3);

  await click('[data-action=start]');
  await sleep(1200);
  check('mode is play after start', (await mode()) === 'play');
  await shot('05-play-start');

  // a wrong key counts as a miss, backspace does nothing harmful on an empty buffer
  await key('Q');
  await special('Backspace', 8);
  const afterMiss = await evaluate(STATE);
  check('wrong key is counted as a miss', afterMiss.wrong === 1, `wrong=${afterMiss.wrong}`);

  const end1 = await play({ midShot: '06-midplay' });
  await sleep(900);
  check('level ends on the result screen', end1.mode === 'result', `mode=${end1.mode}`);
  await shot('07-result-html1');
  check('preview shows the finished HTML', await evaluate(`document.querySelector('#output iframe').srcdoc.includes('<h1>Merhaba Uzay</h1>')`));
  check('all 3 editor lines filled', (await evaluate(`document.querySelectorAll('#code .blank').length`)) === 0);
  check('result shows 3 explanation rows', (await evaluate(`document.querySelectorAll('.explain .row').length`)) === 3);
  check('stars saved for html-1', (await evaluate(`JSON.parse(localStorage.getItem('codbom:v1')).progress.stars['html-1']`)) >= 1);

  log('== Showcase: three targets on screen (HTML level 5)');
  await evaluate('__codbom.showIntro(0, 4)');
  await sleep(400);
  await shot('06a-intro-html5');
  await click('[data-action=start]');
  for (let i = 0; i < 3; i++) {
    await sleep(900);
    await evaluate('__codbom.game.spawnTimer = 0');
  }
  await sleep(2500);
  const show = await evaluate(STATE);
  check('three targets fall at once', show.targets.length === 3, `targets=${show.targets.length}`);
  check('targets start below the HUD bar', show.targets.every((t) => t.y >= 90), JSON.stringify(show.targets.map((t) => Math.round(t.y))));
  await key('<');
  await sleep(150);
  await shot('06b-candidates');
  const xs = await evaluate(`__codbom.game.targets.map(t => Math.round(t.x))`);
  log(`  target x positions: ${JSON.stringify(xs)} (panel left ${await evaluate(`Math.round(document.getElementById('panel').getBoundingClientRect().left)`)})`);
  await special('Escape', 27);
  await sleep(200);
  await click('[data-action=quit]');
  await sleep(300);

  log('== Damage, respawn, pause (HTML level 2)');
  await evaluate('__codbom.showIntro(0, 1)');
  await sleep(300);
  await click('[data-action=start]');
  await sleep(1500);
  const before = await evaluate(STATE);
  // push the target over the editor panel and let it land there
  await evaluate(`(() => { const t = __codbom.game.targets[0]; t.x = document.getElementById('panel').getBoundingClientRect().left + 200; t.t = 0.995; })()`);
  await sleep(400);
  const afterLand = await evaluate(STATE);
  check('a landed line costs one hull', afterLand.hull === before.hull - 1, `hull ${before.hull} -> ${afterLand.hull}`);
  await shot('08-damage');
  await special('Escape', 27);
  await sleep(300);
  check('Esc pauses', (await mode()) === 'pause');
  await shot('09-pause');
  await special('Escape', 27);
  await sleep(300);
  check('Esc resumes', (await mode()) === 'play');
  const end2 = await play();
  await sleep(900);
  check('level 2 finishes after a respawn', end2.mode === 'result');
  check('level 2 result has 2 stars max (took damage)', (await evaluate(`JSON.parse(localStorage.getItem('codbom:v1')).progress.stars['html-2']`)) <= 2);
  await shot('10-result-html2');

  log('== CSS level 1');
  await evaluate('__codbom.showIntro(1, 0)');
  await sleep(500);
  await shot('11-intro-css1');
  await click('[data-action=start]');
  await sleep(800);
  await play();
  await sleep(900);
  check('css preview carries the stylesheet', await evaluate(`document.querySelector('#output iframe').srcdoc.includes('color: magenta;')`));
  await shot('12-result-css1');
  await evaluate(`document.querySelector('#editor-tabs [data-tab=html]').click()`);
  await sleep(200);
  check('locked HTML tab shows the HTML', (await evaluate(`document.querySelector('#code').textContent`)).includes('Merhaba Uzay'));

  log('== JS level 3 (if/else)');
  await evaluate('__codbom.showIntro(2, 2)');
  await sleep(500);
  check('console waits for the full program', (await evaluate(`document.querySelector('#output .console').textContent`)).includes('Program tamamlanınca'));
  await click('[data-action=start]');
  await sleep(800);
  await play();
  await sleep(1200);
  const rows = await evaluate(`[...document.querySelectorAll('#output .console .row')].map(r => r.textContent)`);
  check('console prints the else branch', JSON.stringify(rows) === JSON.stringify(['Enerji az']), JSON.stringify(rows));
  await shot('13-result-js3');

  log('== JS level 4 (loop)');
  await evaluate('__codbom.showIntro(2, 3)');
  await sleep(400);
  await click('[data-action=start]');
  await sleep(800);
  await play();
  await sleep(1200);
  const rows4 = await evaluate(`[...document.querySelectorAll('#output .console .row')].map(r => r.textContent)`);
  check('loop prints three lasers then done', JSON.stringify(rows4) === JSON.stringify(['Lazer 1', 'Lazer 2', 'Lazer 3', 'Hedef temiz']), JSON.stringify(rows4));

  log('== Locks and persistence (no unlock=all)');
  await send('Page.navigate', { url: URL_BASE });
  await sleep(2000);
  await click('[data-action=start]');
  await sleep(300);
  const locked = await evaluate(`[...document.querySelectorAll('.grid.sections .tile')].map(t => t.disabled)`);
  check('CSS and JS sections stay locked until HTML is done', JSON.stringify(locked) === '[false,true,true]', JSON.stringify(locked));
  await click('[data-action=pick-0]');
  await sleep(300);
  const levelLocks = await evaluate(`[...document.querySelectorAll('.grid.levels .tile')].map(t => t.disabled)`);
  check('levels 1-3 open after finishing 1 and 2', JSON.stringify(levelLocks) === '[false,false,false,true,true]', JSON.stringify(levelLocks));
  await shot('14-levels-progress');

  log('== Narrow screen');
  await send('Emulation.setDeviceMetricsOverride', { width: 820, height: 1000, deviceScaleFactor: 1, mobile: false });
  await evaluate('dispatchEvent(new Event("resize")); __codbom.showIntro(0, 0)');
  await sleep(500);
  await shot('15-narrow-intro');

  const errors = consoleMsgs.filter((m) => /^(error|EXCEPTION|LOG ERROR)/.test(m));
  check('no console errors', errors.length === 0, errors.join(' | '));
} catch (err) {
  failures++;
  log(`ERROR ${err.stack ?? err}`);
  try {
    await shot('zz-error');
  } catch {}
} finally {
  log(failures === 0 ? 'ALL CHECKS PASSED' : `${failures} CHECK(S) FAILED`);
  writeFileSync(`${OUT}/report.txt`, report.join('\n'));
  writeFileSync(`${OUT}/console.txt`, consoleMsgs.join('\n'));
  ws?.close();
  chrome.kill();
  process.exit(failures === 0 ? 0 : 1);
}
