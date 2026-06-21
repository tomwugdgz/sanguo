/** 战斗数值引擎 (PRD §6.3) */
import type { General, BattleState, BattleLogEntry } from '@/types';
import { COMBAT_CONSTANTS } from '@/constants/gameRules';
import { getWeapon, getArmor, getBook } from '@/data/equipment';
import { randInt, randFloat, seededRandom } from './random';

/** 有效武力因数 A 值 */
function getStrengthFactor(strength: number): number {
  for (const tier of COMBAT_CONSTANTS.STRENGTH_FACTOR) {
    if (strength >= tier.min) return tier.factor;
  }
  return 45;
}

/** 有效武力因数 */
export function calcEffectiveStrength(general: General): number {
  const A = getStrengthFactor(general.strength);
  const weapon = getWeapon(general.weapon);
  const weaponBonus = weapon ? weapon.attackBonus * 0.5 : 0;  // 武器对有效武力加成
  return A * (general.strength / 100) + randInt(Math.random, 1, 9) + weaponBonus;
}

/** 武将的防御力（来自防具） */
export function getArmorDefense(general: General): number {
  const armor = getArmor(general.armor);
  return armor ? armor.defenseBonus : 0;
}

/** 武将的智力加成（来自书籍） */
export function getIntelBonus(general: General): number {
  const book = getBook(general.book);
  return book ? book.intelBonus : 0;
}

/** 一次伤害计算 (PRD §6.3) */
export function calcDamage(
  attacker: General,
  defender: General,
  attackerMorale: number,
  defenderMorale: number,
): { damage: number; breakdown: { base: number; armor: number; morale: number; random: number } } {
  const A = getStrengthFactor(attacker.strength);
  const effStr = A * (attacker.strength / 100) + randInt(Math.random, 1, 9);
  // 单挑: body=attacker.body, soldiers=1
  // 部队: body=general.body, soldiers=troops
  // 这里统一用单兵计算（简化）
  const soldiers = Math.max(1, attacker.soldiers);
  const baseDamage = (attacker.body / soldiers) * (effStr / 100);
  const armorDefense = getArmorDefense(defender);
  const halfBase = baseDamage / 2;
  const rawDamage = halfBase - armorDefense + randInt(Math.random, -5, 5);
  const moraleMul = (attackerMorale / 100) * (defenderMorale / 100);
  const moraleDamage = Math.max(0, rawDamage) * moraleMul;
  const final = Math.max(0, Math.floor(moraleDamage * randFloat(Math.random, 0.8, 1.2)));
  return {
    damage: final,
    breakdown: { base: baseDamage, armor: armorDefense, morale: moraleMul, random: 0 },
  };
}

/** 计算单次部队伤害（基于士兵数） */
export function calcTroopDamage(
  attackerBody: number,
  attackerStrength: number,
  attackerSoldiers: number,
  attackerWeaponAttack: number,
  defenderArmorDefense: number,
  attackerMorale: number,
): number {
  const A = getStrengthFactor(attackerStrength);
  const effStr = A * (attackerStrength / 100) + randInt(Math.random, 1, 9) + attackerWeaponAttack;
  const baseDamage = (attackerBody / Math.max(1, attackerSoldiers)) * (effStr / 100);
  const halfBase = baseDamage / 2;
  const rawDamage = halfBase - defenderArmorDefense + randInt(Math.random, -5, 5);
  const moraleDamage = Math.max(0, rawDamage) * (attackerMorale / 100);
  return Math.max(0, Math.floor(moraleDamage * randFloat(Math.random, 0.8, 1.2)));
}

/** 模拟一回合战斗 */
export function simulateOneRound(state: BattleState): BattleState {
  if (state.status !== 'ongoing') return state;

  const att = state.attacker;
  const def = state.defender;
  const newLog: BattleLogEntry[] = [...state.log];
  const newTurn = state.turn + 1;

  // 双方各出一名武将（先按 soldiers 降序排，强者先出）
  const attSorted = [...att.generals].sort((a, b) => b.soldiers - a.soldiers);
  const defSorted = [...def.generals].sort((a, b) => b.soldiers - a.soldiers);

  // 攻击方先攻
  for (let i = 0; i < Math.max(attSorted.length, defSorted.length); i++) {
    const aG = attSorted[i];
    const dG = defSorted[i];
    if (aG && dG) {
      const dmg = calcTroopDamage(
        aG.body,
        // 简化: 攻击方武将 strength 通过 id 查表，外部 store 调用时已经传入 soldiers
        // 这里我们用 body 来近似 strength
        Math.min(99, aG.body),
        aG.soldiers,
        0,  // 武器加成在通用 calcDamage 中，部队战用简化版
        0,  // 防具
        att.morale,
      );
      // 守方武将减血、减兵
      dG.soldiers = Math.max(0, dG.soldiers - dmg);
      dG.body = Math.max(0, dG.body - Math.floor(dmg / 50));
      newLog.push({ round: newTurn, type: 'attack', text: `攻方对 ${dG.generalId} 造成 ${dmg} 伤害` });
    }
    // 守方反击（仅当攻击方存在）
    if (dG && attSorted[i]) {
      const aG = attSorted[i];
      const dmg = calcTroopDamage(
        dG.body,
        Math.min(99, dG.body),
        dG.soldiers,
        0,
        0,
        def.morale,
      );
      aG.soldiers = Math.max(0, aG.soldiers - dmg);
      aG.body = Math.max(0, aG.body - Math.floor(dmg / 50));
      newLog.push({ round: newTurn, type: 'attack', text: `守方反击对 ${aG.generalId} 造成 ${dmg} 伤害` });
    }
  }

  // 检查胜负
  const attAlive = attSorted.some((g) => g.soldiers > 0);
  const defAlive = defSorted.some((g) => g.soldiers > 0);
  let status: BattleState['status'] = 'ongoing';
  if (!attAlive && !defAlive) {
    status = 'defenderWin';  // 平局按防守胜
    newLog.push({ round: newTurn, type: 'info', text: '双方全军覆没，判防守胜' });
  } else if (!defAlive) {
    status = 'attackerWin';
    newLog.push({ round: newTurn, type: 'info', text: '攻击方获胜！' });
  } else if (!attAlive) {
    status = 'defenderWin';
    newLog.push({ round: newTurn, type: 'info', text: '防守方获胜！' });
  } else if (newTurn >= COMBAT_CONSTANTS.MAX_BATTLE_ROUNDS) {
    // 超时，按剩余兵力判定
    const attPower = attSorted.reduce((s, g) => s + g.soldiers, 0);
    const defPower = defSorted.reduce((s, g) => s + g.soldiers, 0);
    status = attPower > defPower ? 'attackerWin' : 'defenderWin';
    newLog.push({
      round: newTurn,
      type: 'info',
      text: `达到最大回合数，按兵力判定: ${status === 'attackerWin' ? '攻方胜' : '守方胜'}`,
    });
  }

  return { ...state, turn: newTurn, log: newLog, status, attacker: { ...att, generals: attSorted }, defender: { ...def, generals: defSorted } };
}

/** 撤退：所有攻方武将 soldiers -50% */
export function retreat(state: BattleState): BattleState {
  if (state.status !== 'ongoing') return state;
  const newAtt = {
    ...state.attacker,
    generals: state.attacker.generals.map((g) => ({
      ...g,
      soldiers: Math.floor(g.soldiers * (1 - COMBAT_CONSTANTS.RETREAT_LOSS_RATIO)),
    })),
  };
  const newLog = [
    ...state.log,
    { round: state.turn + 1, type: 'retreat' as const, text: '攻方撤退，损失 50% 兵力' },
  ];
  return { ...state, attacker: newAtt, status: 'retreat', log: newLog };
}

/** 武将经验获取 */
export function gainExp(general: General, exp: number): General {
  let newExp = general.exp + exp;
  let newLevel = general.level;
  let newStrength = general.strength;
  // 升级阈值 = level * 100
  let threshold = newLevel * 100;
  while (newExp >= threshold && newLevel < 8) {
    newExp -= threshold;
    newLevel += 1;
    newStrength = Math.min(99, newStrength + COMBAT_CONSTANTS.LEVELUP_STR_BONUS);
    threshold = newLevel * 100;
  }
  return { ...general, exp: newExp, level: newLevel, strength: newStrength };
}

/** 死亡处理：装备归城 */
export function killGeneral(
  general: General,
  cityTreasure: number,
): { newCityTreasure: number; droppedEquipment: { weapon: number | null; armor: number | null; book: number | null } } {
  const newTreasure = Math.min(99, cityTreasure + 1);  // 死亡留一件装备在城
  return {
    newCityTreasure: newTreasure,
    droppedEquipment: { weapon: general.weapon, armor: general.armor, book: general.book },
  };
}

/** 计算战败方主将的 fate */
export function resolveGeneralFate(
  general: General,
  isAttackerWin: boolean,
): { newStatus: General['status']; captured: boolean; dead: boolean } {
  if (isAttackerWin) {
    // 守方败：主将可能被俘
    if (general.body <= 20 || general.loyalty < 30) {
      return { newStatus: 'prisoner', captured: true, dead: false };
    }
    return { newStatus: 'serve', captured: false, dead: false };
  }
  // 攻方败：撤退
  return { newStatus: 'serve', captured: false, dead: false };
}
