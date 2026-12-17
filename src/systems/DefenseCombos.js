// Links span the arena. Matching is done when planning, never per enemy.
export const links = [
  {id:"shatter",type:"tower",paths:["frost","chain"],name:"Shatter",color:"#9fefff",
    lines:["Frost calls lightning","on its first target.","Nearby foes take 18."],radius:205,damage:18},
  {id:"briar",type:"wall",paths:["thorn","ward"],name:"Briar guard",color:"#b7f484",
    lines:["Each blocked hit","sends out thorns.","Deal 22 and slow."],radius:232,damage:22},
  {id:"vortex",type:"trap",paths:["gravity","fire"],name:"Firestorm",color:"#ffab75",
    lines:["Gravity pulls foes","into a fire burst.","Deal 16, then burn."],radius:265,damage:16},
];

// One path from each structure. A three-way link works from tier I.
export const legendary = [
  {id:"eclipse",paths:["frost","ward","gravity"],name:"Eclipse",color:"#92e8ff",
    lines:["Pulse freezes raiders","for 1.6 seconds and","deals 25 extra."],radius:485,damage:25},
  {id:"sunfall",paths:["chain","thorn","fire"],name:"Sunfall",color:"#ffbc64",
    lines:["Wildfire launches","four solar bolts.","32 damage each."],radius:750,damage:32},
  {id:"bloom",paths:["chain","ward","fire"],name:"Rebirth",color:"#86ffbb",
    lines:["A shield breaking","heals your pet by 12","and blasts for 44."],radius:315,damage:44},
];
const recipes=[...links,...legendary];

export function linked(upgrades) {
  return recipes.filter(link=>link.paths.every(path=>upgrades.some(u=>u?.path===path)));
}

// Each link fires once per triggering attack, never recursively per victim.
export function trigger(f,game,id,point) {
  const link=f.links.find(l=>l.id===id);
  if (!link) return;
  if (id==="eclipse" && !game.enemies.some(e=>!e.isDead && Math.hypot(e.position.x,e.position.y)<=game.defense.radius))return;
  f.count("combos");
  const {x,y}=point;
  const rare=link.paths.length===3;
  const radius=id==="eclipse" ? game.defense.radius : link.radius;
  const flash={x,y,link,life:rare ? .78 : .52,rare,radius,bolts:[]};
  f.flashes.push(flash);
  if (rare) game.feedback.audio.play("evolution");
  if (id==="bloom") game.player.health=Math.min(game.player.maxHealth,game.player.health+12);
  game.feedback.spawnBurst(x,y,link.color,8);
  for (const e of game.enemies) {
    if (e.isDead || (x-e.position.x)**2+(y-e.position.y)**2>radius**2) continue;
    if (id==="eclipse") {
      e.frozen=e.isBoss ? .55 : 1.6;
      e.windup=0;
    }
    if (id==="sunfall") {
      if (flash.bolts.length===4) break;
      flash.bolts.push({...e.position});
    }
    if (id==="briar") e.snared=Math.max(e.snared,.95);
    if (id==="vortex" && !e.burnTicks) {e.burnTicks=3;e.burnTimer=.5;}
    f.hit(game,e,link.damage,id==="vortex"?"ember":id==="briar"?"blade":"storm");
  }
}
