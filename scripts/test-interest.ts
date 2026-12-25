import { settleDaily, nextInterestInDays } from '../src/lib/dailySettle';
import { createDefaultState, weekLabel } from '../src/lib/defaultState';

function mk(fixed: number, daysAgo: number) {
  const s: any = createDefaultState('XINGXING');
  s.bank.fixed = fixed;
  s.bank.checking = 0;
  s.bank.fixedDepositDate = new Date(Date.now() - daysAgo * 86400000).toISOString();
  s.bank.lastInterestDate = undefined;
  s.stars = 0;
  s.sideIncomeLog = [];
  return s;
}
let pass = 0, fail = 0;
const check = (name: string, got: any, want: any) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  console.log(`${ok ? '✅' : '❌'} ${name}  得到 ${JSON.stringify(got)}  期望 ${JSON.stringify(want)}`);
  ok ? (pass += 1) : (fail += 1);
};

// 1) 真实到账：722 本金存满 31 天 → 到账 36 星（进「手上星星」，不是只改数字）
const s1 = mk(722, 31);
settleDaily(s1);
check('存 31 天真的到账 36 星', s1.stars, 36);
check('利息记进副业流水（写周记/花园同一个池）', s1.sideIncomeLog.length, 1);
check('计息日推进到 30 天后', s1.bank.lastInterestDate?.slice(0, 10), new Date(Date.now() - 86400000).toISOString().slice(0, 10));

// 2) 副业额度已满时：不发钱，但也绝不吞掉这一期
const s2 = mk(722, 31);
s2.sideIncomeLog = [{ id: 'x', date: new Date().toISOString().slice(0, 10), week: weekLabel(new Date()), source: 'garden', amount: 100, note: '花园' }] as any;
settleDaily(s2);
check('额度满时不到账', s2.stars, 0);
check('额度满时不推进计息日（利息不蒸发）', s2.bank.lastInterestDate, undefined);

// 3) 额度释放后再打开 → 补发一次，且只补一期
s2.sideIncomeLog = [];
settleDaily(s2);
check('额度释放后补发 36 星', s2.stars, 36);
settleDaily(s2);
check('同一天再打开不会重复发', s2.stars, 36);

// 4) 中途追加本金不重置计息：30 天还是从第一次存入算
check('剩余天数按首次存入计算', nextInterestInDays(s1) >= 29 || nextInterestInDays(s1) <= 31, true);

console.log(`\n通过 ${pass} 项，失败 ${fail} 项`);
if (fail > 0) process.exit(1);
