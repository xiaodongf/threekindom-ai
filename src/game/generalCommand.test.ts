import { describe, expect, it } from 'vitest';
import { buildAssaultConfig, createNewGame } from './engine.js';
import {
  COMMAND_AURA_PER_POINT,
  COMMAND_BASELINE,
  LEADERLESS_COMMAND,
  commandAura,
  commandSteadiness,
  createTacticalBattle,
  getSideCommander,
  previewAttack,
} from './tacticalEngine.js';
import type { TacticalBattleState, TacticalSide } from './tacticalTypes.js';
import type { GameState } from './types.js';

/** Shu marches from Jiangling (Guan Yu, Guan Ping) on Wei's Xiangyang (Cao Ren, walls Lv.4). */
function xiangyangBattle(game: GameState = createNewGame('shu'), troops = 9000): TacticalBattleState {
  const config = buildAssaultConfig(game, 'shu', 'jiangling', 'xiangyang', troops, 'assault', 'guanyu', false)!;
  return createTacticalBattle(game, config, () => 0.1);
}

/** The same battle with every general on `side` given `command`. */
function withCommand(battle: TacticalBattleState, side: TacticalSide, command: number): TacticalBattleState {
  return {
    ...battle,
    units: battle.units.map((u) => (u.side === side && u.heroId ? { ...u, command } : u)),
  };
}

const unitOf = (b: TacticalBattleState, id: string) => b.units.find((u) => u.id === id)!;

/** An attacking squad set right beside the first defending squad. */
function strike(b: TacticalBattleState, attackerId: string) {
  const def = b.units.find((u) => u.side === 'defender')!;
  const atk = unitOf(b, attackerId);
  return previewAttack(b, { ...atk, row: def.row, col: def.col > 0 ? def.col - 1 : def.col + 1 }, def);
}

describe('the commander', () => {
  it('is the living general with the highest Command on each side', () => {
    const battle = xiangyangBattle();
    expect(getSideCommander(battle, 'attacker')?.heroId).toBe('guanyu');
    expect(getSideCommander(battle, 'defender')?.heroId).toBe('caoren');
  });

  it('makes even the squads he does not lead hit harder', () => {
    const battle = xiangyangBattle();
    const support = unitOf(battle, 'atk-support');
    expect(support.heroId).toBeUndefined();
    const great = strike(withCommand(battle, 'attacker', 98), 'atk-support').estimatedDamage;
    const poor = strike(withCommand(battle, 'attacker', 60), 'atk-support').estimatedDamage;
    expect(great).toBeGreaterThan(poor * 1.12);
    expect(commandAura(withCommand(battle, 'attacker', 98), 'attacker')).toBeCloseTo(
      (98 - COMMAND_BASELINE) * COMMAND_AURA_PER_POINT
    );
  });

  it('makes the defenders harder to hurt and steadier under losses', () => {
    const battle = xiangyangBattle();
    const strong = strike(withCommand(battle, 'defender', 95), 'atk-lead');
    const weak = strike(withCommand(battle, 'defender', 62), 'atk-lead');
    expect(strong.estimatedDamage).toBeLessThan(weak.estimatedDamage);
    // Fewer men fall, and each loss shakes them less
    expect(strong.moraleDrop).toBeLessThan(weak.moraleDrop);
    expect(commandSteadiness(withCommand(battle, 'defender', 95), 'defender')).toBeLessThan(
      commandSteadiness(withCommand(battle, 'defender', 62), 'defender')
    );
  });

  it('takes his leadership with him when he falls', () => {
    const battle = xiangyangBattle();
    const headless: TacticalBattleState = {
      ...battle,
      units: battle.units.map((u) => (u.side === 'attacker' && u.heroId ? { ...u, defeated: true, troops: 0 } : u)),
    };
    expect(getSideCommander(headless, 'attacker')).toBeUndefined();
    expect(commandAura(headless, 'attacker')).toBeCloseTo((LEADERLESS_COMMAND - COMMAND_BASELINE) * COMMAND_AURA_PER_POINT);
    expect(commandAura(headless, 'attacker')).toBeLessThan(commandAura(battle, 'attacker'));
  });

  it('marches his army out in better heart than captains alone', () => {
    const led = xiangyangBattle();
    const game = createNewGame('shu');
    for (const h of Object.values(game.generals)) {
      if (h.cityId === 'jiangling') game.generals[h.id] = { ...h, cityId: 'chengdu' };
    }
    const config = buildAssaultConfig(game, 'shu', 'jiangling', 'xiangyang', 9000, 'assault', undefined, false)!;
    const leaderless = createTacticalBattle(game, config, () => 0.1);
    expect(getSideCommander(leaderless, 'attacker')).toBeUndefined();
    expect(unitOf(led, 'atk-support').morale).toBeGreaterThan(unitOf(leaderless, 'atk-support').morale);
  });

  it('shows in the attack preview', () => {
    const preview = strike(xiangyangBattle(), 'atk-support');
    const own = preview.principles.find((p) => p.id === 'commander_atk');
    const foe = preview.principles.find((p) => p.id === 'commander_def');
    expect(own?.label.en).toContain('Guan Yu');
    expect(own?.positive).toBe(true);
    expect(foe?.label.en).toContain('Cao Ren');
    expect(foe?.positive).toBe(false);
  });
});
