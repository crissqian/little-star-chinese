/**
 * 星星获取规则回归测试（真实浏览器点击）
 *
 * 跑法：
 *   npm run build && node scripts/test-economy.cjs
 *
 * 关键点：
 *   - 用真实存在的云端家庭码（LITTLEB2），否则 load_state 成功后
 *     云端会把本地改动覆盖掉，测出来的全是假结果。
 *   - 每个用例前重新灌一次状态 + reload，避免用例之间互相污染。
 *   - 用轮询等条件成立，不用固定 sleep —— 云端同步是异步的，
 *     固定等待会 flaky。
 */
const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const DIST = 'file://' + path.resolve(__dirname, '../dist/index.html');
const SHOT_DIR = '/tmp/econ-shots';
// 专用测试家庭码。注意：后端会拒绝含 "MON" 子串的码（如 ECONOMY01），
// 这是数据库层的既有怪癖，与本次经济模型修复无关。
const CODE = 'TESTC001';

function baseState(overrides = {}) {
  return {
    familyCode: CODE,
    childName: '测试',
    avatar: '🌟',
    stars: 300,
    pets: [
      { id: 'p1', name: '团团', breed: 'ragdoll', hunger: 30, thirst: 30, health: 90, happiness: 80, cleanliness: 85, isSick: false, accessories: {} },
      { id: 'p2', name: '蓝蓝', breed: 'british', hunger: 35, thirst: 25, health: 88, happiness: 75, cleanliness: 80, isSick: false, accessories: {} },
    ],
    bank: { checking: 0, fixed: 0, fixedInterestRate: 0.05 },
    talent: { language: 0, math: 0, english: 0, memory: 0, logic: 0, creativity: 0, music: 0, sports: 0 },
    talentAssessmentDone: false,
    journals: [],
    rewards: [],
    garden: { plots: Array.from({ length: 6 }, () => ({ seedId: null, plantedAt: null })) },
    inventory: [],
    answerRecords: [],
    sideIncomeLog: [],
    voiceNotes: [],
    parentReview: {},
    stickers: [],
    lastBackupDate: '',
    lastVetCheckDate: '',
    createdAt: new Date().toISOString(),
    rev: 20,
    ...overrides,
  };
}

const results = [];
function check(name, pass, detail) {
  results.push({ name, pass, detail });
  console.log(`${pass ? '  PASS' : '  FAIL'}  ${name}${detail ? '  — ' + detail : ''}`);
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** 轮询直到条件成立或超时 */
async function until(fn, timeout = 8000, step = 250) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    if (await fn()) return true;
    await wait(step);
  }
  return false;
}

async function getState(page) {
  return page.evaluate(() => JSON.parse(localStorage.getItem('star_island_state') || 'null'));
}

async function reset(page, state) {
  await page.evaluate(
    (s) => {
      localStorage.setItem('star_island_state', JSON.stringify(s));
      localStorage.setItem('star_island_family_code', s.familyCode);
    },
    state,
  );
  await page.reload({ waitUntil: 'networkidle2' });
  await until(async () => (await getState(page)) !== null);
  // 等云端那一轮同步跑完：否则它会在我们灌完状态之后
  // 把云端版本覆盖回本地，用例就从「300 星」变成「50 星」。
  await wait(2500);
  // 云端已存在的家庭会覆盖本地（这是「云端优先」的既定策略），
  // 所以这里不校验具体星数，只保证状态可用。
  const s = await getState(page);
  if (!s || !Array.isArray(s.garden.plots)) {
    throw new Error('reset 失败：状态结构不完整');
  }
  return s;
}

/** 点底部导航 */
async function nav(page, label) {
  const ok = await page.evaluate((l) => {
    const els = [...document.querySelectorAll('*')].filter(
      (n) => n.children.length === 0 && n.textContent.trim() === l,
    );
    if (!els.length) return false;
    els[els.length - 1].click();
    return true;
  }, label);
  await wait(600);
  return ok;
}

/** 直接给 textarea 赋值（无头 Chrome 里 page.type 打中文不可靠） */
async function fillTextarea(page, text) {
  return page.evaluate((t) => {
    const ta = document.querySelector('textarea');
    if (!ta) return false;
    const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
    setter.call(ta, t);
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  }, text);
}

/** 点按钮（按文字） */
async function clickBtn(page, re) {
  return page.evaluate((src) => {
    const rx = new RegExp(src);
    const el = [...document.querySelectorAll('button')].find((n) => rx.test(n.textContent || ''));
    if (!el) return false;
    el.click();
    return true;
  }, re);
}

/** 按索引点花园地块 */
async function clickPlot(page, index) {
  return page.evaluate((i) => {
    const plots = [...document.querySelectorAll('button')].filter((b) => b.className.includes('aspect-square'));
    if (!plots[i]) return false;
    plots[i].click();
    return true;
  }, index);
}

/** 第几块地成熟了 */
async function readyPlotIndex(page) {
  return page.evaluate(() => {
    const plots = [...document.querySelectorAll('button')].filter((b) => b.className.includes('aspect-square'));
    for (let i = 0; i < plots.length; i += 1) {
      if ((plots[i].textContent || '').includes('成熟')) return i;
    }
    return -1;
  });
}

(async () => {
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--allow-file-access-from-files', '--no-sandbox'],
    defaultViewport: { width: 430, height: 932, deviceScaleFactor: 2 },
  });
  const [page] = await browser.pages();
  page.on('dialog', (d) => d.accept());

  // 拦掉所有 Supabase REST（load_state / save_state）请求：
  // 测试必须跑在「纯本地」状态上，否则云端会把我们刚灌进去的测试数据覆盖掉，
  // 用例就会莫名其妙地变成 stars=50。题库（storage 路径）仍然放行。
  await page.setRequestInterception(true);
  page.on('request', (req) => {
    if (req.url().includes('/rest/v1/')) return req.abort();
    return req.continue();
  });

  await page.goto(DIST, { waitUntil: 'domcontentloaded' });

  /* ---------------- 用例 1：周记 ---------------- */
  console.log('\n=== 用例 1：周记不能再刷星 ===');
  await reset(page, baseState());
  await nav(page, '周记');
  await clickBtn(page, '写本周周记');
  await wait(400);

  await clickBtn(page, '保存');
  await wait(400);
  let st = await getState(page);
  check('空白内容不能保存', st.journals.length === 0 && st.stars === 300, `journals=${st.journals.length} stars=${st.stars}`);

  await fillTextarea(page, '今天很开心');
  await wait(200);
  await clickBtn(page, '保存');
  await wait(400);
  st = await getState(page);
  check('字数不足不能保存', st.journals.length === 0 && st.stars === 300, '写了 5 个字被拦下');

  await fillTextarea(
    page,
    '我和小朋友一起去了动物园，看到了长颈鹿和大象，还吃了冰淇淋，特别好玩，下次还想去看看。',
  );
  await wait(200);
  await clickBtn(page, '保存');
  const gotJournal = await until(async () => {
    const s = await getState(page);
    return s.stars === 305 && s.journals.length === 1;
  });
  st = await getState(page);
  check('首次保存周记 +5⭐ 且入库', gotJournal, `stars=${st.stars} journals=${st.journals.length}`);

  await clickBtn(page, '写本周周记');
  await wait(400);
  await fillTextarea(page, '又补充了一句。');
  await wait(200);
  await clickBtn(page, '保存修改');
  await wait(700);
  st = await getState(page);
  check('改周记不再重复加星', st.stars === 305, `stars=${st.stars}`);

  // 删除按钮：周记卡片右侧那个没有文字、只有一个 svg 的按钮
  const deleted = await page.evaluate(() => {
    const btns = [...document.querySelectorAll('button')];
    const cand = btns.filter((b) => !b.textContent.trim() && b.querySelector('svg[class*="trash"]'));
    if (!cand.length) return false;
    cand[0].click();
    return true;
  });
  check('找得到删除按钮', deleted);
  await wait(900);
  st = await getState(page);
  check('删除周记会退回那 5⭐', st.stars === 300 && st.journals.length === 0, `stars=${st.stars} journals=${st.journals.length}`);

  await clickBtn(page, '写本周周记');
  await wait(400);
  await fillTextarea(page, '这是我第二次写周记，今天下午去了图书馆借了三本书，还和妈妈一起做了饭。');
  await wait(200);
  await clickBtn(page, '保存');
  await wait(700);
  st = await getState(page);
  check('同一天再写周记拿不到星', st.stars === 300, `stars=${st.stars}`);

  /* ---------------- 用例 2：花园 ---------------- */
  console.log('\n=== 用例 2：花园生长周期 ===');
  await reset(page, baseState());
  await nav(page, '花园');

  const seedOk = await page.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find(
      (n) => n.className.includes('shrink-0') && /胡萝卜/.test(n.textContent),
    );
    if (!b) return false;
    b.click();
    return true;
  });
  await wait(300);
  const beforePlant = (await getState(page)).stars;
  await clickPlot(page, 0);
  const plantedOk = await until(async () => {
    const s = await getState(page);
    return s.garden.plots[0].seedId === 'carrot';
  });
  st = await getState(page);
  check('可以种下胡萝卜', seedOk && plantedOk, `seedId=${st.garden.plots[0].seedId}`);
  check('种下扣 8 星', st.stars === beforePlant - 8, `${beforePlant} → ${st.stars}`);

  const beforeEarly = st.stars;
  await clickPlot(page, 0);
  await wait(500);
  st = await getState(page);
  check('未成熟不能收获', st.stars === beforeEarly && st.garden.plots[0].seedId === 'carrot', `stars=${st.stars}`);

  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('star_island_state'));
    s.garden.plots = s.garden.plots.map((p) =>
      p.seedId ? { seedId: p.seedId, plantedAt: Date.now() - 21 * 60 * 60 * 1000 } : p,
    );
    localStorage.setItem('star_island_state', JSON.stringify(s));
  });
  // 写完 localStorage 必须重载，否则页面还在用内存里的旧 state，注入等于没写
  await page.reload({ waitUntil: 'networkidle2' });
  await wait(1200);
  await nav(page, '花园');
  const idx = await readyPlotIndex(page);
  check('21 小时后显示成熟', idx >= 0, `index=${idx}`);
  const beforeHarvest = (await getState(page)).stars;
  await clickPlot(page, idx);
  const harvested = await until(async () => {
    const s = await getState(page);
    return s.garden.plots[idx].seedId === null;
  });
  st = await getState(page);
  check('成熟后可以收获 +10⭐', harvested && st.stars === beforeHarvest + 10, `${beforeHarvest} → ${st.stars}`);
  check('收成计入副业流水', (st.sideIncomeLog || []).some((r) => r.source === 'garden'), JSON.stringify(st.sideIncomeLog?.slice(-1)));

  /* ---------------- 用例 3：副业周额度 100 封顶 ---------------- */
  console.log('\n=== 用例 3：副业周额度 100 封顶 ===');
  await reset(page, baseState());
  await nav(page, '花园');
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('star_island_state'));
    const today = new Date().toISOString().slice(0, 10);
    s.sideIncomeLog = [{ id: 'x1', date: today, week: 'x', source: 'garden', amount: 98, note: '测试灌水' }];
    s.garden.plots = s.garden.plots.map(() => ({ seedId: 'carrot', plantedAt: Date.now() - 25 * 60 * 60 * 1000 }));
    localStorage.setItem('star_island_state', JSON.stringify(s));
  });
  await nav(page, '首页');
  await nav(page, '花园');
  const idx3 = await readyPlotIndex(page);
  const before3 = (await getState(page)).stars;
  await clickPlot(page, idx3);
  await wait(600);
  st = await getState(page);
  check('额度只剩 2 时收成只给 2', st.stars === before3 + 2, `${before3} → ${st.stars}`);

  const idx4 = await readyPlotIndex(page);
  const before4 = (await getState(page)).stars;
  await clickPlot(page, idx4);
  await wait(600);
  st = await getState(page);
  check('额度满后收成 0 星（地照常清空）', st.stars === before4, `${before4} → ${st.stars}`);

  /* ---------------- 用例 4：奖励页双额度 ---------------- */
  console.log('\n=== 用例 4：奖励页显示双额度 ===');
  await reset(page, baseState());
  await nav(page, '奖励');
  const rewardText = await page.evaluate(() => document.body.innerText);
  check('奖励页显示学习上限 300', /300/.test(rewardText));
  check('奖励页显示副业上限 100', /100/.test(rewardText));
  check('奖励页提到宠物开销 196', /196/.test(rewardText));
  await page.screenshot({ path: `${SHOT_DIR}/rewards.png` });

  await nav(page, '首页');
  await page.screenshot({ path: `${SHOT_DIR}/home.png` });

  await browser.close();

  const failed = results.filter((r) => !r.pass);
  console.log(`\n${'─'.repeat(52)}`);
  console.log(`共 ${results.length} 项，通过 ${results.length - failed.length}，失败 ${failed.length}`);
  if (failed.length) {
    console.log('\n失败项：');
    failed.forEach((f) => console.log(`  - ${f.name}  ${f.detail || ''}`));
    process.exit(1);
  }
  console.log('全部通过 ✅');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
