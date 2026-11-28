import { describe, expect, it } from 'vitest';
import { applyTacticalBattleOutcome, createNewGame } from './engine.js';
import {
  createTacticalBattle,
  extractTacticalBattleOutcome,
  previewAttack,
} from './tacticalEngine.js';
import type { TacticalBattleState, TacticalUnit } from './tacticalTypes.js';
import type { GameState } from './types.js';

/** Shu marches from Jiangling on Wei's Xiangyang (walls Lv.4). */
function xiangyangBattle(game: GameState = createNewGame('shu'), troops = 9000): TacticalBattleState {
  return createTacticalBattle(
    game,
    {
      id: 't-remnants',
      fromCityId: 'jiangling',
      toCityId: 'xiangyang',
      attackerFaction: 'shu',
      defenderFaction: 'wei',
      playerSide: 'attacker',
      primaryTroops: troops,
      tactic: 'assault',
      attackerGeneralId: 'guanyu',
      consumeAP: true,
    },
    () => 0.1
  );
}

/** The first attacking and defending squads, the attacker set right beside the defender. */
function facingPair(battle: TacticalBattleState): { atk: TacticalUnit; def: TacticalUnit } {
  const def = battle.units.find((u) => u.side === 'defender')!;
  const atk = battle.units.find((u) => u.side === 'attacker')!;
  const col = def.col > 0 ? def.col - 1 : def.col + 1;
  return { atk: { ...atk, row: def.row, col }, def };
}

describe('remnant squads', () => {
  it('hit in step with the men they have left', () => {
    const battle = xiangyangBattle();
    const { atk, def } = facingPair(battle);
    // A garrison squad big enough that no blow below is capped by the men it has
    const target = { ...def, troops: 50000, maxTroops: 50000 };
    const kills = (men: number) => previewAttack(battle, { ...atk, troops: men }, target).estimatedDamage;

    // A squad never kills more men in one blow than it has
    for (const men of [1, 10, 60, 150]) expect(kills(men)).toBeLessThanOrEqual(men);
    expect(kills(1)).toBeLessThan(kills(100));
    // Twice the men, twice the dead, at every size from a remnant to a host
    for (const men of [150, 400, 1500, 4000]) {
      expect(kills(2 * men) / kills(men)).toBeGreaterThan(1.9);
      expect(kills(2 * men) / kills(men)).toBeLessThan(2.1);
    }
  });

  it('counter-attack with the strength of their survivors', () => {
    const battle = xiangyangBattle();
    const { atk, def } = facingPair(battle);
    // A large, steady defender, so the blow neither wipes it out nor breaks it
    const steady = { ...def, maxTroops: 20000, morale: 100 };
    const blow = previewAttack(battle, { ...atk, troops: 3000 }, { ...steady, troops: 20000 }).estimatedDamage;
    const counterWith = (survivors: number) =>
      previewAttack(battle, { ...atk, troops: 3000 }, { ...steady, troops: blow + survivors }).counterDamage;

    const fullCounter = counterWith(4000);
    expect(fullCounter).toBeGreaterThan(80);
    // Fifty men left standing answer like fifty men, under the old 80-man floor
    const remnant = counterWith(50);
    expect(remnant).toBeGreaterThan(0);
    expect(remnant).toBeLessThan(50);
  });
});

describe('a squad that breaks under a blow', () => {
  it('does not strike back', () => {
    const battle = xiangyangBattle();
    const { atk, def } = facingPair(battle);
    const steady = previewAttack(battle, atk, { ...def, morale: 100 });
    expect(steady.counterDamage).toBeGreaterThan(0);

    const shaken = previewAttack(battle, atk, { ...def, morale: 3 });
    expect(shaken.estimatedDamage).toBeLessThan(def.troops);
    expect(shaken.moraleDrop).toBeGreaterThanOrEqual(3);
    expect(shaken.counterDamage).toBe(0);
  });

  it('still strikes back when Death Ground holds its morale', () => {
    const battle = xiangyangBattle();
    const { atk, def } = facingPair(battle);
    const desperate = previewAttack(battle, atk, { ...def, morale: 3, deathGroundTurns: 2 });
    expect(desperate.counterDamage).toBeGreaterThan(0);
  });
});

describe('garrisons after a battle', () => {
  it('a captured city holds only the attackers who survived', () => {
    const game = createNewGame('shu');
    const outcome = {
      ...extractTacticalBattleOutcome(xiangyangBattle(game)),
      attackerWon: true,
      attackerRemainingTroops: 320,
      defenderRemainingTroops: 0,
    };
    const after = applyTacticalBattleOutcome(game, outcome, () => 0.99);
    expect(after.cities.xiangyang.owner).toBe('shu');
    expect(after.cities.xiangyang.troops).toBe(320);
  });

  it('a city that held keeps only its surviving defenders', () => {
    const game = createNewGame('shu');
    const outcome = {
      ...extractTacticalBattleOutcome(xiangyangBattle(game)),
      attackerWon: false,
      attackerRemainingTroops: 2000,
      defenderRemainingTroops: 260,
    };
    const after = applyTacticalBattleOutcome(game, outcome, () => 0.99);
    expect(after.cities.xiangyang.owner).toBe('wei');
    expect(after.cities.xiangyang.troops).toBe(260);
  });
});
