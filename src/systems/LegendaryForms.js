import { damageEnemy } from "./EnemyDamage.js";
import { applyPlayerHeal } from "./BuildFamilyEffects.js";
import { applySlow } from "./BuildEvolutionSystem.js";
import { drawField, drawFlash, drawFormHud, drawRecipes } from "./LegendaryArt.js";

const keys=["arcaneBolt","orbitingBlade","holyPulse","lightningMark"];
const names=["Dawn Bolt","Moon Blades","Ember Bell","Stormcall"];
export const forms=[
  ["eruption",2,3,"Volcanic Tempest","On Stormcall","Three fiery thunderbolts erupt in the pack.", "#ff9459",3.9],
  ["winter",0,1,"Winter’s Edge","On dash","Orbiting ice swords follow you and slow nearby foes.", "#8deaff",2.4],
  ["pack",1,2,"Blood Moon","On blade hit","Twin spectral wolves strike and steal up to 2 HP.", "#f498ea",3.4],
  ["phoenix",0,2,"Phoenix Oath","On bell pulse","Unfurl burning wings. Rise once with 35% HP.", "#ffce60",4.2],
  ["wire",1,3,"Stormweave","On blade hit","Lightning jumps through up to six nearby foes.", "#86ffe0",2.7],
  ["lance",0,3,"Aurora Lance","On Dawn Bolt","A charged beam pierces a line through the horde.", "#c3b7ff",3.2]
].map(([id,a,b,name,trigger,description,tint,cooldown],index)=>({
  type:"legendaryForm",id,pair:[keys[a],keys[b]],art:[a,b],recipe:names[a]+" + "+names[b],
  name,trigger,description,tint,cooldown,index
}));

const dist=(p,q)=>(p.x-q.x)**2+(p.y-q.y)**2;
const facing=(p,q)=>Math.atan2(q.y-p.y,q.x-p.x);
const place=(p,a,r)=>({x:p.x+r*Math.cos(a),y:p.y+r*Math.sin(a)});
const base=w=>w.evolvesFrom??w.id;

export class LegendaryForms{
  fx=[];
  queue=[];
  scratch=[];
  next=0;
  casts=0;
  spent=false;
  rotation=0;
  lastDraftLevel=0;
  clearField(){
    this.fx.length=0;
    this.queue.length=0;
    this.order=null;
  }
  available(g){
    const ranks=new Map();
    for(const w of g.weaponSystem.weapons.values())ranks.set(base(w),w.level);
    return forms.filter(f=>f.pair.every(k=>ranks.has(k))&&ranks.get(f.pair[0])+ranks.get(f.pair[1])>=4);
  }
  draft(g,choices){
    if(this.form||g.player.level<7||g.player.level-this.lastDraftLevel<2||choices.length<3||choices.some(c=>c.type==="pact"))return;
    const available=this.available(g);
    if(!available.length||choices[2].type==="specialize"||/evolution/i.test(choices[2].type))return;
    // Keep two ordinary choices and rotate every eligible pair before repeating.
    this.lastDraftLevel=g.player.level;
    choices[2]={...available[this.rotation++%available.length]};
  }
  hint(g,choice){
    if(this.form||choice.type!=="newWeapon")return;
    for(const w of g.weaponSystem.weapons.values()){
      const f=forms.find(f=>f.pair.includes(choice.weaponId)&&f.pair.includes(base(w)));
      if(f)return "Legend   ·   "+f.name;
    }
  }
  take(g,choice){
    if(this.form||g.player.level<7)return;
    const f=this.available(g).find(f=>f.id===choice.id);
    if(!f)return;
    this.form=f;
    this.add("crown",g.player.position,f.tint,1.15,{size:215});
    g.feedback.audio.play("ascend");
    g.combat.notice(g,g.player.position,f.name,f.tint);
  }
  add(kind,p,tint,life,details={}){
    if(this.fx.length>=22)this.fx.shift();
    this.fx.push({kind,x:p.x,y:p.y,tint,life,age:0,...details});
  }
  arrive(g,choice){
    this.clearField();
    this.travel={time:0,choice};
  }
  fall(g,boss){
    const q=boss.position;
    this.add("fall",q,boss.guardian.color,2.1,{size:302,id:boss.guardian.id});
    g.feedback.audio.play("finisher");
  }
  revive(g){
    if(this.spent||this.form?.id!=="phoenix"||g.subBiomeSystem.stash)return false;
    this.spent=true;
    const p=g.player;
    p.isDead=false;p.health=Math.max(1,Math.ceil(p.maxHealth*.35));
    p.invincibilityTime=2.1;
    this.add("wings",p.position,this.form.tint,1.28,{size:360});
    g.combat.notice(g,p.position,"Reborn",this.form.tint);
    g.feedback.audio.play("ascend");
    return true;
  }
  cast(g,w,target){
    const f=this.form;
    if(!f||this.order||g.combat.clock<this.next)return;
    const id=base(w);
    if(id!==["lightningMark",null,"orbitingBlade","holyPulse","orbitingBlade","arcaneBolt"][f.index])return;
    this.order={point:target?{...target}:null};
  }
  dash(g,p,dash){
    if(this.form?.id==="winter"&&g.combat.clock>=this.next)this.order={point:p};
    if(this.form)this.add("wake",dash,this.form.tint,.48,{to:{...p}});
  }
  nearest(g,p,range,skip){
    let best=null,score=range*range;
    for(const e of g.collisionSystem.enemyGrid.query(p,range,this.scratch)){
      if(e.isDead||skip?.has(e))continue;
      const d=dist(p,e.position);
      if(d<score){score=d;best=e;}
    }
    return best;
  }
  fire(g,point){
    const f=this.form,p=g.player.position,t=f.tint,c=g.combat;
    const power=21+Math.min(g.player.level,48)*1.6;
    this.next=c.clock+f.cooldown;
    this.casts++;
    g.feedback.audio.play("myth",{index:f.index});
    switch(f.id){
      case "eruption":
        for(let i=0;i<3;i++){
          this.queue.push({at:c.clock+i*.31,kind:f.id,point,power});
        }
        break;
      case "winter":
        this.add("winter",p,t,1.85,{size:180});
        for(let i=0;i<5;i++)this.queue.push({at:c.clock+i*.37,kind:f.id,power});
        break;
      case "pack":{
        const a=facing(p,point);
        for(const side of [-1,1]){
          const start=place(p,a+side*1.57,128);
          const to=place(point,a+side*.5,72);
          this.add("wolf",start,t,.58,{to,side});
          this.queue.push({at:c.clock+.27,kind:f.id,point:to,power});
        }
        break;
      }
      case "phoenix":
        this.add("wings",p,t,.77,{size:252});
        c.burst(g,p,245,power*1.42,"ember");
        break;
      case "wire":{
        let q=p;
        const used=new Set();
        for(let i=0;i<6;i++){
          const e=this.nearest(g,i?q:point,i?308:152,used);
          if(!e)break;
          used.add(e);
          this.add("arc",q,t,.34+i*.047,{to:{...e.position}});
          damageEnemy(g,e,power*(1.25-i*.1),null,"storm");
          q=e.position;
        }
        break;
      }
      case "lance":{
        const angle=facing(p,point),dx=Math.cos(angle),dy=Math.sin(angle);
        this.add("beam",p,t,.51,{to:place(p,angle,825)});
        let n=0;
        for(const e of g.collisionSystem.enemyGrid.query(p,880,this.scratch)){
          const x=e.position.x-p.x,y=e.position.y-p.y,d=x*dx+y*dy;
          if(!e.isDead&&d>=0&&d<=825&&Math.abs(x*dy-y*dx)<43+e.radius){
            damageEnemy(g,e,power*1.7,{x:dx,y:dy},"dawn");
            if(++n>=16)break;
          }
        }
        break;
      }
    }
  }
  update(g,dt){
    if(this.travel&&(this.travel.time+=dt)>1.45)this.travel=null;
    let n=0;
    for(const f of this.fx)if((f.age+=dt)<f.life)this.fx[n++]=f;
    this.fx.length=n;
    if(g.player.downed){this.queue.length=0;this.order=null;return;}
    if(!this.form)return;
    const c=g.combat,p=g.player.position;
    // Resolve after the grid rebuild, outside the weapon and collision iterators.
    if(this.order){
      const target=this.order.point??this.nearest(g,p,550)?.position;
      this.order=null;
      if(target)this.fire(g,target);
    }
    for(let i=this.queue.length-1;i>=0;i--){
      const event=this.queue[i];
      if(event.at>c.clock)continue;
      this.queue.splice(i,1);
      const {point,power,kind}=event;
      if(kind==="eruption"){
        const q=this.nearest(g,point,350)?.position??point;
        this.add("thunder",q,this.form.tint,.49,{size:144});
        c.burst(g,q,144,power*.88,"ember");
      }else if(kind==="winter"){
        for(const e of g.collisionSystem.enemyGrid.query(p,305,this.scratch)){
          if(!e.isDead&&!e.isBoss&&dist(p,e.position)<(189+e.radius)**2)applySlow(e,.73,.7);
        }
        c.burst(g,p,189,power*.38,"blade");
      }else{
        if(this.nearest(g,point,130))applyPlayerHeal(g,1);
        c.burst(g,point,130,power*.94,"blade");
      }
    }
  }
  ground(ctx,g){drawField(ctx,g,this);}
  foreground(ctx,g){drawFlash(ctx,g,this);}
  hud(ctx,g){drawFormHud(ctx,g,this);}
  notes(ctx,g){drawRecipes(ctx,g,this,forms);}
}
