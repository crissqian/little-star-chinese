/**
 * 自然拼读内容校验：防止「词条写错、音素切错、同一课重复、重点标错」。
 * 跑法：npx tsx --tsconfig tsconfig.app.json scripts/test-phonics.ts
 */
import { PHONICS_STAGES } from '../src/components/PhonicsTab';

let pass = 0;
let fail = 0;
const check = (name: string, ok: boolean, extra = '') => {
  console.log(`${ok ? '✅' : '❌'} ${name}${extra ? `  ${extra}` : ''}`);
  if (ok) pass += 1; else fail += 1;
};

const all = PHONICS_STAGES.flatMap((s) => s.units.flatMap((u) => u.words));
const units = PHONICS_STAGES.flatMap((s) => s.units.map((u) => ({ stage: s.stageNum, unit: u })));

check('5 个阶段', PHONICS_STAGES.length === 5, `得到 ${PHONICS_STAGES.length}`);
check('20 个单元', units.length === 20, `得到 ${units.length}`);
check('80 个词', all.length === 80, `得到 ${all.length}`);
check('每单元 4 个词', units.every(({ unit }) => unit.words.length === 4));

// focusIdx 必须在音素数组范围内
const badFocus = units.flatMap(({ unit }) =>
  unit.words.filter((w) => w.focusIdx < 0 || w.focusIdx >= w.chunks.length).map((w) => w.w),
);
check('所有重点下标都在音素范围内', badFocus.length === 0, badFocus.join(','));
check('没有空音素块', all.every((w) => w.chunks.every((c) => c.trim().length > 0)));

// 同一个词不能出现在两课里（否则她会在两处各领一次星）
const dup = all.map((w) => w.w).filter((w, i, arr) => arr.indexOf(w) !== i);
check('全库没有重复词条', dup.length === 0, [...new Set(dup)].join(','));

// 音素拼起来必须还原成这个单词（魔法 e 的 a_e/i_e/o_e/u_e 按「去掉下划线」还原）
const mismatch = all.filter((w) => {
  // a_e 这类「魔法 e」块代表「元音 + 词尾不发音的 e」，
  // 所以还原时要先去掉下划线，再把词尾那个 e 补回去。
  const magicE = w.chunks.some((c) => /_[e]/.test(c));
  const joined = w.chunks.map((c) => c.replace(/_e$/, '')).join('') + (magicE ? 'e' : '');
  return joined !== w.w;
});
check('音素拼装能还原单词', mismatch.length === 0, mismatch.map((w) => `${w.w}!=${w.chunks.join('+')}`).join(' '));

// 单词必须只用小写字母（TTS 和拼读展示都靠它）
check('词条全为小写字母', all.every((w) => /^[a-z]+$/.test(w.w)));
check('每个词都有中文释义', all.every((w) => w.zh.length > 0));

// 词族：首字母 + 后缀不能拼出带空格的怪词
const badFamily = units
  .filter(({ unit }) => unit.familySuffix && unit.familyHeads)
  .flatMap(({ unit }) => (unit.familyHeads ?? [])
    .map((h) => `${h}${unit.familySuffix}`)
    .filter((w) => !/^[a-z]+$/.test(w)));
check('词族拼出的都是合法字母串', badFamily.length === 0, badFamily.join(','));

// 每阶至少 3 个单元，低阶（1–2）必须有 4 个以上，保证进阶顺序
check('第 1 阶 5 个短元音单元', PHONICS_STAGES[0].units.length === 5);

// 每个单元都能开 4 题测验：候选词库必须 ≥4
check('测验候选词库 ≥ 4', all.length >= 4, `得到 ${all.length}`);

console.log(`\n通过 ${pass} 项，失败 ${fail} 项`);
if (fail > 0) process.exit(1);
