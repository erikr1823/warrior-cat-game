import { leaveRune,crossRune } from "./RuneDash.js";
import { damageEnemy } from "./EnemyDamage.js";
import { applySlow } from "./BuildEvolutionSystem.js";
import { weave } from "../config/SpellRunes.js";

const dist=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
function direction(a,b){
  const x=b.x-a.x,y=b.y-a.y,length=Math.hypot(x,y)||1;
  return {x:x/length,y:y/length};
}

// A trigger only requests a cast. Resolve it after the collision grid rebuild
// so damage callbacks cannot change a live weapon or collision iterator.
export class Spellcraft {
  crossings=0;
  casts=0;
  wolves=0;
  remaining=0;
  fx=[];
  events=[];
  scratch=[];
  bind(ids,evolved=false){
    this.clear();
    this.spell=weave(ids,evolved);
  }
  clear(){
    this.rune=null;
    this.fx.length=this.events.length=0;
    this.pending=null;
  }
  request(trigger,enemy){
    if(this.spell?.trigger.id!==trigger||this.pending||this.remaining>0||this.resolving)return;
    this.pending={enemy};
  }
  effect(kind,p,life,details={}){
    this.fx.push({kind,x:p.x,y:p.y,life,age:0,color:this.spell.color,...details});
  }
  schedule(delay,kind,point,power,target){
    this.events.push({delay,kind,point,power,target});
  }
  nearby(g,p,r){
    return g.collisionSystem.enemyGrid.query(p,r+96,this.scratch);
  }
  nearest(g,p,r,skip){
    let best=null,distance=r*r;
    for(const e of this.nearby(g,p,r)){
      if(e.isDead||skip?.has(e))continue;
      const d=dist(e.position,p);
      if(d<distance){best=e;distance=d;}
    }
    return best;
  }
  cast(g){
    const {element,modifier,cooldown}=this.spell;
    const p=g.player.position,origin={x:p.x,y:p.y-35};
    const enemy=this.pending.enemy;
    this.pending=null;
    const target=enemy&&!enemy.isDead&&dist(p,enemy.position)<850**2 ? enemy :
      this.nearest(g,enemy?.position??p,650)??this.nearest(g,p,700);
    const point={...(target?.position??enemy?.position??p)};
    const meteor=modifier.id==="meteor";
    const time=meteor ? .56 : .27;
    const power=this.spell.powerAt(g.player.level);
    this.remaining=cooldown;
    this.casts++;
    this.called=false;
    this.defeat=null;
    g.feedback?.audio.play("runeCast",{index:element.index});
    this.effect("cast",origin,.42);
    this.effect("bolt",meteor?{x:point.x-145,y:point.y-408}:origin,time,{to:point,meteor});
    if(modifier.id==="pull"){
      this.effect("pull",point,.72);
      let count=0;
      for(const e of this.nearby(g,point,286)){
        if(e.isDead||e.isBoss||dist(point,e.position)>286**2)continue;
        e.applyKnockback(direction(e.position,point),Math.min(950,Math.sqrt(dist(e.position,point))*6));
        if(++count===14)break;
      }
    }
    if(meteor)this.effect("mark",point,time,{size:170});
    this.schedule(time,"strike",point,power,target);
    if(modifier.id==="echo")this.schedule(time+.5,"repeat",point,power*.6,target);
  }
  hit(g,e,power,point){
    if(e.isDead)return;
    const element=this.spell.element.id;
    if(element==="shade"&&e.health<.35*e.maxHealth)power*=2;
    if(element==="ice"&&!e.isBoss)applySlow(e,.65,2);
    const killed=g.previewHit?g.previewHit(e,power):damageEnemy(g,e,power,direction(point,e.position),"rune");
    if(killed&&!this.called&&!this.defeat)this.defeat={...e.position};
  }
  resolve(g,event){
    const {point:q,power,kind,target}=event;
    if(kind==="thunder"||kind==="double"){
      const from=kind==="thunder"?{x:q.x,y:q.y-160}:q;
      const prey=this.nearest(g,q,kind==="thunder"?333:668);
      if(!prey)return;
      this.effect("arc",from,.34,{to:{...prey.position},branch:2});
      this.hit(g,prey,power,from);
    }else if(kind==="wolf"){
      if(!target.isDead)this.hit(g,target,power,q);
      return;
    }else this.blast(g,event);
    if(this.defeat&&!this.called){
      this.called=true;
      const prey=this.nearest(g,this.defeat,460);
      if(!prey)return;
      this.wolves++;
      this.effect("wolf",this.defeat,.66,{target:prey});
      this.schedule(.41,"wolf",this.defeat,12+Math.min(20,g.player.level),prey);
    }
  }
  ascend(g,q,power){
    const id=this.spell.element.id;
    if(id==="ember"){
      const d=direction(g.player.position,q);
      this.effect("dragon",q,1.15,{right:d.x>=0});
      for(let i=1;i<4;i++){
        this.schedule(.21*i,"flame",{x:q.x+94*d.x*i,y:q.y+94*d.y*i},power*.41);
      }
    }else if(id==="ice"){
      this.effect("spire",q,.92);
      this.schedule(.8,"shatter",q,power*.86);
    }else if(id==="storm"){
      this.effect("cloud",q,1.72);
      for(let i=1;i<=3;i++)this.schedule(.43*i,"thunder",q,power*.47);
    }else{
      const p={x:g.player.position.x+81,y:g.player.position.y-22};
      this.effect("twin",p,1.55,{pet:g.saveData?.selectedCharacter??g.pet,right:q.x>=p.x});
      for(const delay of [.34,1.02])this.schedule(delay,"double",p,power*.58);
    }
  }
  blast(g,{point:q,power,kind,target}){
    const {element,modifier}=this.spell;
    const burning=kind==="burn"||kind==="flame",first=kind==="strike";
    if(first&&g.combat?.craft===this){
      leaveRune(this,q,this.spell);
      g.combat.ground?.touch(g,q,element.id);
    }
    if(first&&this.spell.evolved)this.ascend(g,q,power);
    const size=kind==="shatter"?201:kind==="flame"?103:modifier.id==="meteor"?170:108;
    this.effect(burning?"coal":"blast",q,burning ? .37 : .58,{size,element:element.id});
    if(first)g.feedback?.audio.play("runeImpact",{index:element.index});
    if(first&&element.id==="ember"){
      this.schedule(.41,"burn",q,power*.29);
      this.schedule(.82,"burn",q,power*.29);
    }
    // Query once per explosion. Secondary arcs use the buffer only after this loop.
    let count=0;
    for(const e of this.nearby(g,q,size)){
      if(e.isDead||dist(e.position,q)>(size+e.radius)**2)continue;
      this.hit(g,e,power,q);
      if(++count===10)break;
    }
    const forks=first&&modifier.id==="fork"?2:0;
    const bolts=forks+(element.id==="storm"&&!burning?1:0);
    if(bolts){
      const used=new Set([target]);
      for(let i=0;i<bolts;i++){
        const e=this.nearest(g,q,350,used);
        if(!e)break;
        used.add(e);
        this.effect("arc",q,.42,{to:{...e.position},color:i<forks?"#71dcff":this.spell.color,branch:i});
        this.hit(g,e,power*.5,q);
      }
    }
  }
  update(g,dt,from=null){
    this.remaining=Math.max(0,this.remaining-dt);
    if(g.player.downed||g.player.isDead){this.clear();return;}
    let n=0;
    for(const f of this.fx)if((f.age+=dt)<f.life)this.fx[n++]=f;
    this.fx.length=n;
    this.resolving=true;
    try{
      crossRune(g,this,dt,from);
      for(let i=this.events.length-1;i>=0;i--){
        const event=this.events[i];
        if((event.delay-=dt)>0)continue;
        this.events.splice(i,1);
        this.resolve(g,event);
      }
      if(this.pending)this.cast(g);
    }finally{this.resolving=false;}
  }
}
