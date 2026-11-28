import { describe, expect, it } from 'vitest';
import { createNewGame } from './engine.js';
import {
  FRONTAGE_OVERFLOW,
  createTacticalBattle,
  getWallFrontage,
  menBroughtToBear,
  previewAttack,
} from './tacticalEngine.js';
import type { TacticalBattleState, TacticalUnit } from './tacticalTypes.js';

/** Shu marches from Jiangling on Wei's Xiangyang (walls Lv.4). */
function xiangyangBattle(): TacticalBattleState {
  return createTacticalBattle(
    createNewGame('shu'),
    {
      id: 't-frontage',
      fromCityId: 'jiangling',
      toCityId: 'xiangyang',
      attackerFaction: 'shu',
      defenderFaction: 'wei',
      playerSide: 'attacker',
      primaryTroops: 9000,
      tactic: 'assault',
      attackerGeneralId: 'guanyu',
      consumeAP: true,
    },
    () => 0.1
  );
}

/**
 * The garrison squad holding the north gate (on the works), resized to `men`, and the lead attacking
 * squad set right beside it.
 */
function gateAssault(battle: TacticalBattleState, men = 2000): { atk: TacticalUnit; holder: TacticalUnit } {
  const def = battle.units.find((u) => u.side === 'defender' && u.row === 3 && u.col === 6)!;
  const atk = battle.units.find((u) => u.side === 'attacker')!;
  return { atk: { ...atk, row: def.row, col: def.col - 1 }, holder: { ...def, troops: men, maxTroops: men } };
}

/** The same battle with the holder's tile turned to open ground. */
function offTheWorks(battle: TacticalBattleState, holder: TacticalUnit): TacticalBattleState {
  const grid = battle.grid.map((row) => row.map((t) => ({ ...t })));
  grid[holder.row][holder.col] = { ...grid[holder.row][holder.col], type: 'plains', gateHp: undefined };
  return { ...battle, grid };
}

describe('frontage on the walls', () => {
  it('lets only so many attackers strike a squad holding the works at once', () => {
    const battle = xiangyangBattle();
    const { atk, holder } = gateAssault(battle);
    const frontage = holder.maxTroops * getWallFrontage(battle);
    const kills = (men: number) => previewAttack(battle, { ...atk, troops: men }, holder).estimatedDamage;

    // Up to the frontage every man counts
    expect(menBroughtToBear(battle, { ...atk, troops: frontage }, holder)).toBe(frontage);
    expect(kills(frontage) / kills(frontage / 2)).toBeCloseTo(2, 1);
    // Beyond it, the men waiting at the ladders add only a little
    expect(kills(2 * frontage) / kills(frontage)).toBeCloseTo(1 + FRONTAGE_OVERFLOW, 1);
  });

  it('does not hold back numbers in the open, or the defenders', () => {
    const battle = xiangyangBattle();
    const { atk, holder } = gateAssault(battle);
    const frontage = holder.maxTroops * getWallFrontage(battle);

    const open = offTheWorks(battle, holder);
    const killsInOpen = (men: number) => previewAttack(open, { ...atk, troops: men }, holder).estimatedDamage;
    expect(killsInOpen(2 * frontage) / killsInOpen(frontage)).toBeCloseTo(2, 1);

    // The garrison strikes out from its walls with every man it has
    const target = { ...atk, troops: 50000, maxTroops: 50000 };
    const defKills = (men: number) =>
      previewAttack(battle, { ...holder, troops: men, maxTroops: men }, target).estimatedDamage;
    expect(defKills(4000) / defKills(2000)).toBeCloseTo(2, 1);
  });

  it('narrows as the walls rise', () => {
    const battle = xiangyangBattle();
    for (let level = 1; level < 5; level++) {
      expect(getWallFrontage({ ...battle, cityDefense: level + 1 })).toBeLessThan(
        getWallFrontage({ ...battle, cityDefense: level })
      );
    }
  });

  it('decides a blow the same way at any size', () => {
    const battle = xiangyangBattle();
    // An attacking squad three times the size of the squad it assaults kills the same share of it
    const shares = [500, 2000, 8000].map((men) => {
      const { atk, holder } = gateAssault(battle, men);
      return previewAttack(battle, { ...atk, troops: 3 * men }, holder).estimatedDamage / men;
    });
    for (const share of shares) expect(share).toBeCloseTo(shares[0], 2);
  });

  it('is called out on a blow it holds back', () => {
    const battle = xiangyangBattle();
    const { atk, holder } = gateAssault(battle);
    const frontage = holder.maxTroops * getWallFrontage(battle);
    const tagOf = (men: number) =>
      previewAttack(battle, { ...atk, troops: men }, holder).principles.find((p) => p.id === 'wall_frontage');
    expect(tagOf(frontage / 2)).toBeUndefined();
    expect(tagOf(2 * frontage)?.value).toBe(`-${Math.round((1 - (1 + FRONTAGE_OVERFLOW) / 2) * 100)}% ATK`);
  });
});
