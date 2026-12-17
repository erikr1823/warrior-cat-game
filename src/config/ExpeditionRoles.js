// The two workshop keys describe storage, not species. Training belongs to a
// position in the squad so changing a portrait never erases a trained role.
export const roles = [
  {key:"odin", slot:"guardian", id:"odin", name:"Odin", title:"Shieldbreaker", skill:"Iron Roar", tint:"#ffac6b",
    effect:["Strike from afar.","Repel nearby foes."], advanced:["Strike from afar.","Repel a wider crowd."], bonus:"Wider shockwave", final:"Interrupt elite casts", cd:3.5, power:23, range:650},
  {key:"bruce", slot:"bruce", id:"bramblepaw", name:"Bruce", title:"Ranger", skill:"Star Volley", tint:"#fcdd87",
    effect:["Fire twin arrows.","Elites come first."], advanced:["Fire three arrows.","Elites come first."], bonus:"A third arrow", final:"+50% vs elites and bosses", cd:1.85, power:12, range:795},
  {key:"bloom", slot:"bramblepaw", id:"bramblepaw", name:"Whiskers", title:"Mender", skill:"Briar Bloom", tint:"#72ebbc",
    effect:["Lash out with vines.","Heal every third cast."], advanced:["Lash out with vines.","Heal every other cast."], bonus:"Heal every two casts", final:"Recharge leader skill", cd:2.85, power:17, range:615},
  {key:"storm", slot:"odin", id:"odin", name:"Minnie", title:"Tempest", skill:"Arc Flash", tint:"#a6c9ff",
    effect:["Chain lightning","through nearby foes."], advanced:["Chain lightning","through four foes."], bonus:"One more lightning arc", final:"Longer lightning jumps", cd:2.7, power:14, range:675},
];

export const bondLevels=[0,45,180,600,1700];
export function bondRank(xp) {
  let rank=1;
  while(rank<bondLevels.length && xp>=bondLevels[rank])rank++;
  return rank;
}

export function normalizeBonds(data) {
  const bonds={};
  for(const {key} of roles){
    const value=data?.[key];
    bonds[key]=Number.isSafeInteger(value)?Math.max(0,Math.min(value,bondLevels.at(-1))):0;
  }
  return bonds;
}
