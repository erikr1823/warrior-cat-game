import { petPose } from "../assets/patrol/PetSkins.js";

const round=Math.round;
const point=p=>({x:round(p.x),y:round(p.y)});
const actors=items=>items.filter(o=>!o.isDead);
function id(c,e){
  if(!c.ids){c.ids=new WeakMap();c.serial=0;}
  if(!c.ids.has(e))c.ids.set(e,++c.serial);
  return c.ids.get(e);
}

// Send rendered frames only. Never serialize a profile, crop, photo or save.
export function appearance(role){
  if(!role.pet?.skin)return null;
  const atlas=document.createElement("canvas");
  atlas.width=512;atlas.height=400;
  const g=atlas.getContext("2d");
  for(const [row,dir] of ["down","up","left","right"].entries()){
    for(let i=0;i<4;i++)g.drawImage(petPose(role.pet.skin,role.id,dir,i),128*i,100*row,128,100);
  }
  return atlas.toDataURL("image/webp",.84);
}
function pet(role,p){
  return {name:role.name,id:role.id,tint:role.tint,position:point(p.position),dir:p.dir||p.facing,
    moving:p.moving??p.isMoving,phase:p.phase??p.animFrame,health:Math.ceil(p.health),maxHealth:p.maxHealth,
    downed:!!p.downed,invincible:p.invincibilityTime>0};
}

export function snapshot(game,c){
  const s=game.expedition,p=game.player,m=s.partner,gate=s.gate,r=s.rescue;
  const w=game.weaponSystem,b=w.getOrbitingBladeWeapon();
  const near=o=>Math.abs(o.x-p.position.x)<1850&&Math.abs(o.y-p.position.y)<1320;
  const drops=items=>actors(items).filter(o=>near(o.position)).map(o=>[round(o.position.x),round(o.position.y),o.radius,o.tier,o.renderSize]);
  const types=[],enemies=[];
  for(const e of game.enemies){
    if(!near(e.position)&&!e.isBoss)continue;
    let type=types.indexOf(e.type);
    if(type<0){type=types.length;types.push(e.type);}
    const row=[id(c,e),type,round(e.position.x),round(e.position.y),round(e.health/e.maxHealth*100),
      round(e.renderSize),round(e.spawnTime*100),e.velocity.x>0?1:0,e.isDead?-1:e.hitFlashTime>0?1:0];
    if(e.hunt||e.guardian||e.isBoss||e.isEliteModified||e.attackAnticipation||e.frozen||e.warden||e.roleColor){
      row.push({hunt:e.hunt,guardian:e.guardian?{color:e.guardian.color}:null,isBoss:e.isBoss,
        isEliteModified:e.isEliteModified,modifierColor:e.modifierColor,wind:e.wind,dx:e.dx,dy:e.dy,
        attackAnticipation:e.attackAnticipation,frozen:e.frozen,collisionRadius:e.collisionRadius,
        role:e.role,roleColor:e.roleColor,name:e.name,warden:e.warden});
    }
    enemies.push(row);
  }
  const data={world:game.worldMap.activeWorldId,time:s.time,level:p.level,xp:p.xp/p.xpToNextLevel,kills:game.killCount,
    leader:pet(s.leader,p),partner:{...pet(m,m),cd:m.cd,cooldown:m.cooldown,speed:m.speedScale,
      sprint:m.sprint,dash:m.dashCD||0,spell:m.spellCD||0,talents:m.talents},
    ack:c.input?.stamp,trial:s.trial,result:s.result,draft:s.draft&&{...s.draft,left:s.draft.hostReady?Math.ceil((s.draft.deadline-performance.now())/1000):null},boost:s.boost,effects:s.effects,
    rescue:r?{left:r.left,progress:r.progress,leader:r.pet===p}:null,
    gate:gate?{p:gate.p,left:gate.left,inside:gate.inside,count:gate.count,hold:gate.hold,
      guards:gate.guards.map(e=>({position:point(e.position),health:e.health,maxHealth:e.maxHealth,isDead:e.isDead}))}:null,
    types,enemies,gems:drops(game.xpGems),coins:drops(game.coinPickups),magnets:drops(game.magnetSystem.pickups),chests:drops(game.chests),
    hazards:game.hazardSystem.hazards.map(h=>({kind:h.kind,x:h.x,y:h.y,warnTime:h.warnTime,warnMax:h.warnMax,
      dir:h.dir,length:h.length,width:h.width,baseAngle:h.baseAngle,spread:h.spread,range:h.range,radius:h.radius,
      innerRadius:h.innerRadius,outerRadius:h.outerRadius,exploded:h.exploded,flashTime:h.flashTime,
      color:h.color,guardian:typeof h.guardian==="string"?h.guardian:undefined,trail:!!h.trail})),
    bolts:game.hazardSystem.projectiles.filter(near).map(o=>[round(o.x),round(o.y),o.radius,o.color,o.guardian,o.vx,o.vy]),
    shots:actors(game.projectiles).filter(o=>near(o.position)).map(o=>[round(o.position.x),round(o.position.y),
      round(o.velocity.x),round(o.velocity.y),o.visualStyle,o.renderRadius]),
    blades:b?w.getOrbitingBladePositions(b,p.position).map(o=>({angle:o.angle,outer:o.outer,reach:o.reach})):[],
    evolved:!!b?.isEvolution,fx:w.visualEffects.filter(v=>v.type==="lightning"||v.type==="pulse").map(v=>({
      type:v.type,life:v.life,maxLife:v.maxLife,visualStyle:v.visualStyle,radius:v.radius,
      position:v.position&&point(v.position),start:v.start&&point(v.start),end:v.end&&point(v.end)})),
    bells:game.wilds.bells.filter(near).map(o=>({x:o.x,y:o.y,spent:(game.wilds.spent.get(o.x+","+o.y)||0)-game.survivalTime})),
    hits:game.damageNumbers.slice(-22).map(d=>[round(d.position.x),round(d.position.y),round(d.amount),d.isCrit,round(100*d.life/d.maxLife)]),
    hero:w.hero.effects.map(e=>({origin:point(e.origin),age:e.age,life:e.life,radius:e.radius,special:e.special})),
    herbs:game.subBiomeSystem.getHerbPickups().map(point),
    markers:game.subBiomeSystem.stash?[]:[...game.spawner.getRunDirector().getEventMarkers(),...game.poiSystem.getMarkers()].filter(near)
      .map(o=>({x:o.x,y:o.y,type:o.type,label:o.label,color:o.color,radius:o.radius,discovered:o.discovered,icon:o.icon,glowPhase:s.time,bobPhase:s.time})),
    overlay:game.subBiomeSystem.getWorldOverlay(),portal:game.subBiomeSystem.getPortalMarker?.()||null};
  return data;
}
