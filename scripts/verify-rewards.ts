import { migrateRewardCatalog, REWARD_CATALOG } from '../src/lib/defaultState';

// 模拟用户设备上已存在的旧状态：300 星星余额、旧价格、本周 183 星
const legacy: any = {
  familyCode: 'STAR2026',
  childName: '小朋友',
  avatar: '🌟',
  stars: 300,
  bank: { checking: 0, fixed: 90, fixedInterestRate: 0.05 },
  rewards: [
    { id: 'r1', name: '看动画片30分钟', cost: 20, icon: '📺', claimed: false },
    { id: 'r2', name: '去公园玩', cost: 30, icon: '🌳', claimed: false },
    { id: 'r3', name: '选一个小玩具', cost: 50, icon: '🧸', claimed: false },
    { id: 'r4', name: '吃一次冰激凌', cost: 15, icon: '🍦', claimed: false },
    { id: 'r5', name: '去游乐场', cost: 100, icon: '🎡', claimed: false },
  ],
  answerRecords: [],
};

const before = JSON.stringify(legacy);
const changed = migrateRewardCatalog(legacy);

console.log('changed:', changed);
console.log('stars 保留:', legacy.stars, legacy.stars === 300 ? 'OK' : 'FAIL');
console.log('bank 保留:', JSON.stringify(legacy.bank));
console.log('奖励条数:', legacy.rewards.length, '(应为 6，r6 自动补齐)');

for (const item of REWARD_CATALOG) {
  const r = legacy.rewards.find((x: any) => x.id === item.id);
  const ok = r && r.cost === item.cost && r.name === item.name;
  console.log(` ${ok ? 'OK ' : 'FAIL'} ${item.id} ${r?.name} ${r?.cost}  余额${legacy.stars} → ${legacy.stars >= r.cost ? '可兑换' : `还差 ${r.cost - legacy.stars}`}`);
}

// 二次调用应幂等
const again = migrateRewardCatalog(legacy);
console.log('二次迁移 changed:', again, again === false ? 'OK' : 'FAIL');
console.log('余额未被迁移改动:', legacy.stars === 300 ? 'OK' : 'FAIL');
void before;
