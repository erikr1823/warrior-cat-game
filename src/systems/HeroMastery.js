import { guardians } from "../config/BiomeBosses.js";
import { FloatingLabel } from "../entities/FloatingLabel.js";

export const milestones=[0,120,700,3200,11000];
export const masteryPaths={
  odin:[
    ["Bastion","Iron Oath clears nearby enemy shots and shields Odin for 1.1 seconds."],
    ["Aftershock","Iron Oath strikes again at Odin’s feet after 0.45 seconds for 60% damage."],
  ],
  bramblepaw:[
    ["Deadeye","Focus Starfall into a narrow fan with two extra pierces per arrow."],
    ["Nightfall","Starfall sends a second fan of five arrows behind Bruce."],
  ],
};

export function normalizeMastery(data) {
  const result={};
  for (const id of Object.keys(masteryPaths)) {
    const raw=data?.[id];
    const xp=Number.isSafeInteger(raw?.xp)?Math.max(0,raw.xp):0;
    const seals=guardians.filter(g=>Array.isArray(raw?.seals)&&raw.seals.includes(g.id)).map(g=>g.id);
    result[id]={xp,seals,path:raw?.path===1?1:0};
  }
  return result;
}

export function masteryRank(xp) {
  let rank=1;
  while (rank<milestones.length && xp>=milestones[rank]) rank++;
  return rank;
}

export function masteryFor(game) {
  return game.saveData.heroMastery?.[game.player.characterId];
}

// Progress belongs to the active pet, even when a helper lands the last hit.
// Save at milestones and guardian defeats. Normal end/return flows also save.
export function rewardMastery(game,enemy) {
  const record=masteryFor(game);
  if (!record || game.godMode || game.debugStartSurvivalTime>0) return;
  const oldRank=masteryRank(record.xp);
  const points=enemy.guardian?75:enemy.isElite||enemy.isEliteModified?4:1;
  record.xp+=points;
  game.runTracker.masteryEarned=(game.runTracker.masteryEarned??0)+points;
  const rank=masteryRank(record.xp);
  const first=enemy.guardian && !record.seals.includes(enemy.type);
  if (first) record.seals.push(enemy.type);
  if (oldRank!==rank||enemy.guardian) {
    const {x,y}=game.player.position;
    const pet=game.player.characterId==="odin"?"Odin":"Bruce";
    const line=rank!==oldRank?pet+"  ·  Mastery "+rank:
      first?enemy.name+" seal  ·  +75 mastery":"+75 mastery";
    game.floatingLabels.push(new FloatingLabel(x,y-150,line,{color:"#ffe59b",life:2.1,velocityY:-34}));
    game.saveSystem.save(game.saveData);
  }
}
