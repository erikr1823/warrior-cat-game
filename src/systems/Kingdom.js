import { guardians } from "../config/BiomeBosses.js";
import { FloatingLabel } from "../entities/FloatingLabel.js";

// Project ids are the permanent guardian ids. A favor is an exclusive loadout
// choice. No passive stat stacking for clearing more floors or both heroes.
export const projects = [
  {id:"ironmane", name:"Crown Gate", art:0, favor:"Fleet paws", detail:"Dash cooldown is 10% shorter.",
    apply:({player})=>{player.dashCooldownScale*=.9;}},
  {id:"briarhart", name:"Moonbloom Garden", art:1, favor:"Second bloom", detail:"Once per patrol, heal 20% of max HP when a hit leaves you alive below 35%."},
  {id:"vesper", name:"Night Market", art:2, favor:"Quickening", detail:"Your hero skill recharges 16% sooner.",
    alternative:{id:"moonveil", favor:"Moonveil", detail:"Casting your hero skill grants 1.4 seconds of protection."}},
  {id:"akhru", name:"Beacon of Souls", art:3, favor:"Soul magnet", detail:"Pull in loot from 20% farther away.",
    apply:({runModifiers:m})=>{m.pickupRangeMultiplier*=1.2;}},
  {id:"mourningWing", name:"Odin’s Monument", art:4, favor:"Iron heart", detail:"Start each patrol with 12 more max HP.",
    apply:({player})=>{player.maxHealth+=12;player.health+=12;}},
  {id:"caldera", name:"Ember Forge", art:5, favor:"Heavy blows", detail:"Deal 12% more damage. Move 5% slower.",
    apply:({runModifiers:m})=>{m.damageMultiplier*=1.12;m.moveSpeedMultiplier*=.95;}},
  {id:"lexara", name:"Bruce’s Monument", art:6, favor:"Swift strike", detail:"Increase attack speed by 7%.",
    apply:({runModifiers:m})=>{m.attackSpeedMultiplier*=1.07;}},
  {id:"blighttail", name:"Apothecary", art:7, favor:"Sage’s tonic", detail:"Earn 8% more XP on patrol.",
    apply:({runModifiers:m})=>{m.xpMultiplier*=1.08;}},
  {id:"rimehide", name:"Frost Lanterns", art:8, favor:"Ice runner", detail:"Move 9% faster on patrol.",
    apply:({runModifiers:m})=>{m.moveSpeedMultiplier*=1.09;}},
  {id:"ossaryn", name:"Royal Standard", art:9, cosmetic:true, favor:"Royal crown", detail:"Wear the crown in town and on patrol. Keep your chosen favor."},
];

export const projectFor = id => projects.find(p=>p.id===id);
export function favorFor(id) {
  return projectFor(id) ?? projects.find(p=>p.alternative?.id===id)?.alternative;
}

export function normalizeKingdom(raw, mastery) {
  // Import pre-kingdom saves once. Explicit progress takes precedence after
  // migration so later practice runs cannot leak mastery seals into town.
  const legacy = raw == null;
  const valid = a => Array.isArray(a) ? a : [];
  const prior = legacy ? [...valid(mastery?.odin?.seals), ...valid(mastery?.bramblepaw?.seals)] : valid(raw.restored);
  const restored = guardians.map(g=>g.id).filter(id=>prior.includes(id));
  const unseen = restored.filter(id=>legacy || valid(raw?.unseen).includes(id));
  const canEquip = projects.some(p=>!p.cosmetic && restored.includes(p.id) &&
    (p.id===raw?.favor || (p.alternative && p.alternative.id===raw?.favor)));
  return {restored, unseen, favor:canEquip ? raw.favor : null,
    crown:restored.includes("ossaryn") && raw?.crown===true};
}

export function restoreTown(game,enemy) {
  if (!enemy.guardian || !enemy.isBoss || game.debugRun || game.godMode || game.debugStartSurvivalTime>0) return;
  const town = game.saveData.kingdom;
  const project = projectFor(enemy.type);
  if (!project || town.restored.includes(project.id)) return;
  town.restored.push(project.id);
  town.unseen.push(project.id);
  (game.runTracker.restorations ??= []).push(project.name);
  game.saveSystem.save(game.saveData);
  return project;
}

export function applyKingdom(game) {
  const town = game.saveData.kingdom;
  const player = game.player;
  player.royalCrown = town.crown;
  player.townFavor = town.favor;
  favorFor(town.favor)?.apply?.(game);
}

export function bloomAfterHit(game, player) {
  if (player.townFavor!=="briarhart" || !game || player.bloomUsed ||
      player.health<=0 || player.health>=player.maxHealth*.35) return;
  player.bloomUsed=true;
  const heal=Math.round(player.maxHealth*.2);
  player.health+=heal;
  const {x,y}=player.position;
  game.floatingLabels.push(new FloatingLabel(x,y-120,"Moonbloom  +"+heal,{color:"#98ffcf",life:1.8,velocityY:-30}));
  game.feedback.spawnBurst(x,y,"#81f9c5",14);
}
