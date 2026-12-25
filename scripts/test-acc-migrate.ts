import { createDefaultState, migrateAppState } from '../src/lib/defaultState';
const s: any = createDefaultState('XINGXING');
s.pets = [{ ...s.pets[0], accessories: { hat: 'acc_hat_crown', clothes: 'acc_clo_uniform', item: 'acc_item_star' } },
          { ...s.pets[0], accessories: { hat: null, clothes: 'uniform', item: 'umbrella' } }];
const changed = migrateAppState(s);
console.log('changed', changed);
console.log(JSON.stringify(s.pets.map((p: any) => p.accessories)));
console.log(JSON.stringify(s.pets.map((p:any)=>p.accessories)) === JSON.stringify([{hat:'crown',clothes:'uniform',item:'star_toy'},{hat:null,clothes:'uniform',item:'umbrella'}]) ? 'PASS' : 'FAIL');
