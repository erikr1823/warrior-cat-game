import { getAllEvolutions } from "./EvolutionDefinitions.js";
import { getPassiveDefinition } from "./PassiveDefinitions.js";
import { GameConfig } from "./GameConfig.js";

// Stable ids keep older rewards, synergy checks and save data compatible.
export const paths = {
  arcaneBolt: {
    link: "Every third volley fires a second bolt at the nearest foe.", art: 0, kind: "Weapon", color: "#ffc561",
    branches: [
      ["fan", "Split Dawn", "Fire two extra bolts in a fan. Each side bolt deals 55% damage."],
      ["lance", "Sunlance", "Drive one bolt through four extra enemies. Deal 45% more damage."],
    ],
  },
  orbitingBlade: {
    link: "Add a blade to the orbit.", art: 1, kind: "Weapon", color: "#71f3cd",
    branches: [
      ["tide", "High Tide", "Blades sweep out and return, cutting across a much wider area."],
      ["guard", "Close Guard", "Pull blades close and spin 65% faster. Contact hits more often."],
    ],
  },
  holyPulse: {
    link: "Heal 2 HP when a pulse hits.", art: 2, kind: "Spell", color: "#ff9470",
    branches: [
      ["echo", "Aftershock", "Each blast leaves a second explosion at its origin after 0.6 seconds."],
      ["ward", "Hearth Ward", "Repel the crowd. Hits shield you for 0.8s, once every 1.65s."],
    ],
  },
  lightningMark: {
    link: "Add a lightning strike to every cast.", art: 3, kind: "Spell", color: "#91ceff",
    branches: [
      ["fork", "Forked Sky", "Each strike jumps to two more enemies within 310 units."],
      ["hunt", "Kingslayer", "The first bolt hunts the strongest foe. Bosses and elites take triple damage."],
    ],
  },
};

export function routeFor(choice) {
  const evolution = getAllEvolutions().find(e => e.baseWeaponId === choice.weaponId ||
    e.evolvedWeaponId === choice.weaponId || e.requiredPassiveId === choice.passiveId);
  if (!evolution) return null;
  const base = GameConfig.weapons[evolution.baseWeaponId];
  const relic = getPassiveDefinition(evolution.requiredPassiveId);
  return { ...paths[base.id], base, relic, evolution };
}

export function guidedDraft(game, pool, focusId, first, sample, count) {
  const ws = game.weaponSystem;
  const selected = [];
  const add = item => {
    if (item && selected.length < count && !selected.includes(item)) selected.push(item);
  };
  const weapons = pool.filter(c => c.weaponId && paths[c.weaponId]);
  const owned = weapons.filter(c => c.type === "weaponUpgrade");
  // Branch choices are inserted here, outside the ordinary reward pool.
  // A second weapon taken before specializing the starter queues both choices.
  const pending = [...ws.weapons.values()].filter(w => paths[w.id] && !w.branch);
  const next = pending.find(w => w.id === focusId) ?? pending[0];
  const focus = next ? ws.buildWeaponChoice(next.id) : (owned.find(c => c.weaponId === focusId) ?? owned[0]);
  const ready = ws.getAvailableEvolutions(game);
  if (ready.length) {
    for (const evolution of ready) add({
      type: "weaponEvolution", evolution, weaponId: evolution.baseWeaponId,
      name: evolution.evolvedName, description: evolution.description, rankLabel: "Evolve now",
    });
  } else if (focus) {
    const weapon = ws.getWeapon(focus.weaponId);
    const route = routeFor(focus);
    if (!weapon.branch) {
      for (const [branch, name, description] of route.branches) add({
        ...focus, type: "specialize", branch, name,
        description:game.combat&&branch==="ward"
          ? "Repel the crowd. Hits shield you for 0.36s, once every 1.65s."
          : description,
        stat: focus.description,
      });
    } else {
      const partner = pool.find(c => c.type === "newPassive" && c.passiveId === route.relic.id);
      if (weapon.level >= route.evolution.requiredLevel) add(partner);
      add(focus);
      if (weapon.level >= 3) add(partner);
    }
  }
  // The third slot remains open to traits, cross-weapon combos and other paths.
  const available = pool.filter(item => !selected.includes(item) &&
    !selected.some(p => p.weaponId && p.weaponId === item.weaponId));
  const extra = available.filter(c => c.type === "newWeapon");
  if (extra.length && (first || selected.length < 2 || game.player.level % 3 === 0)) add(sample(extra,1)[0]);
  const combo = available.filter(c => c.type === "synergy" || c.type === "buildEvolution");
  if (combo.length && selected.length < 2) add(sample(combo,1)[0]);
  const random = available.filter(c => !selected.includes(c));
  sample(random, count - selected.length).forEach(add);
  return describeDraft(game, selected);
}

export function describeDraft(game, selected) {
  const ws = game.weaponSystem;
  return selected.map(choice => {
    const route = routeFor(choice);
    if (!route) return choice;
    const w = ws.getWeapon(route.base.id) ?? ws.getWeapon(route.evolution.evolvedWeaponId);
    const branch = route.branches.find(b => b[0] === w?.branch);
    return { ...choice, route, branchName: branch?.[1],
      paired: game.passiveSystem.ownsPassive(route.relic.id),
      pathRank: w?.level ?? 0, evolved: ws.ownsWeapon(route.evolution.evolvedWeaponId) };
  });
}
