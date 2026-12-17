import { applyPlayerHeal } from "./BuildFamilyEffects.js";
import { applySlow } from "./BuildEvolutionSystem.js";
import { damageEnemy } from "./EnemyDamage.js";
import { rect,frame,text } from "./DenHall.js";

// Short, local fronts interrupt the ambient season. Markers lock in world space.
const regions={
  castleCourtyard:["Crown tempest","rain","#91dcff","bolt"],
  summerForest:["Sunshower","leaf","#baff87","heal"],
  moonlitForest:["Silver wind","star","#c8b0ff","dash"],
  ancientCrypt:["Grave mist","mist","#6afaea","slow"],
  graveyard:["Spirit rain","wisp","#8dffcb","heal"],
  cursedRuins:["Cinderfall","fire","#ffa956","bolt"],
  royalArchive:["Gilded gale","leaf","#ffe392","skill"],
  plagueVault:["Spore tide","spore","#caff5e","slow"],
  frostBarrow:["Ice squall","snow","#bdeaff","slow"],
  boneCrypt:["Dragon eclipse","star","#ff96ae","bolt"]
};
const tips={bolt:"Lure foes into strikes",heal:"Stand in blooms to heal",slow:"Fields slow enemies",dash:"Catch sparks to dash",skill:"Catch pages to recharge"};
const tau=Math.PI*2;
const inside=(a,b,r)=>(a.x-b.x)**2+(a.y-b.y)**2<r*r;
const motes=Array.from({length:76},(_,i)=>({u:(i*.61803)%1,v:(i*.3591)%1,s:3+(i%6),k:.72+(i%9)*.061}));
const wrap=v=>v-Math.floor(v);

export class BiomeFront {
  active=false;
  marks=[];
  reset(id){
    this.id=id;this.profile=regions[id];
    this.active=false;this.clock=0;this.marks.length=0;
    this.next=10;
  }
  update(g,dt){
    const id=g.worldMap.activeWorldId;
    if(id!==this.id)this.reset(id);
    if(!this.profile||g.coop?.started||g.beacon||g.expedition||g.defense||g.subBiomeSystem.stash)return;
    this.clock+=dt;
    if(g.bossActive||g.campaign?.phase==="boss"||g.entrance){
      this.active=false;this.marks.length=0;this.next=Math.max(this.next,this.clock+5);return;
    }
    if(!this.active){
      if(this.clock<this.next)return;
      this.active=true;this.age=this.clock-this.next;this.count=0;this.next=this.clock+39;
      [this.name,this.style,this.color,this.effect]=this.profile;
    }else this.age+=dt;
    if(this.age>=10){
      this.active=false;this.marks.length=0;return;
    }
    if(this.count<3&&this.age>=this.count*3+.25){
      this.count++;
      const p=g.player.position;
      const a=this.count*2.4;
      const enemy=this.effect==="bolt"||this.effect==="slow";
      const target=enemy&&g.enemies.find(e=>!e.isDead&&!e.isBoss&&inside(e.position,p,504));
      const spot=target?target.position:{x:p.x+Math.cos(a)*92,y:p.y+Math.sin(a)*92};
      this.marks.push({x:spot.x,y:spot.y,age:0,used:false,r:enemy?184:130});
    }
    for(const m of this.marks){
      m.age+=dt;
      if(m.used||m.age<.85||m.age>2.65)continue;
      if(this.effect==="bolt"||this.effect==="slow"){
        m.used=true;
        let left=15;
        for(const e of g.enemies){
          if(e.isDead||e.isBoss||!inside(e.position,m,m.r))continue;
          if(this.effect==="bolt")damageEnemy(g,e,16+g.player.level*2);
          else if(!(e.slowTime>0))applySlow(e,.46,2.7);
          if(!--left)break;
        }
      }else if(inside(g.player.position,m,m.r)){
        m.used=true;
        if(this.effect==="heal")applyPlayerHeal(g,Math.ceil(g.player.maxHealth*.035));
        if(this.effect==="dash")g.player.dashCooldown=0;
        if(this.effect==="skill")g.weaponSystem.hero.remaining=Math.max(0,g.weaponSystem.hero.remaining-1.5);
      }
      if(m.used){
        m.pulse=m.age;
        g.feedback.spawnBurst(m.x,m.y,this.color,8);
      }
    }
  }

  draw(ctx,g){
    const t=this.age,cam=g.camera;
    ctx.save();
    ctx.fillStyle=ctx.strokeStyle=this.color;
    ctx.globalAlpha=Math.min(1,t,10-t)*.57;
    ctx.lineWidth=3;
    ctx.beginPath();
    const n=g.ui.mobile?46:76;
    for(let i=0;i<n;i++){
      const {u,v,s,k}=motes[i];
      const wind=t*k;
      const x=wrap(u-wind*.098-cam.position.x*.00012)*1950-15;
      const y=wrap(v+wind*(this.style==="rain" ? .72:this.style==="fire"||this.style==="wisp"?-.14:.15)-cam.position.y*.00015)*1130-25;
      if(this.style==="rain"){ctx.moveTo(x,y);ctx.lineTo(x-10,y+24+s);}
      else if(this.style==="leaf"){ctx.moveTo(x,y);ctx.ellipse(x,y,s*1.65,s*.56,wind*3+i,0,tau);}
      else if(this.style==="star"||this.style==="snow"){
        ctx.moveTo(x-s,y);ctx.lineTo(x+s,y);ctx.moveTo(x,y-s);ctx.lineTo(x,y+s);
      }else if(this.style==="mist"){
        ctx.moveTo(x,y);ctx.quadraticCurveTo(x+65,y+s*2,x+117,y-5);
      }else if(this.style==="fire"||this.style==="wisp"){ctx.moveTo(x,y);ctx.lineTo(x+s,y-s*2);}
      else{ctx.moveTo(x+s,y);ctx.arc(x,y,s,0,tau);}
    }
    if(this.style==="leaf")ctx.fill();else ctx.stroke();
    for(const m of this.marks){
      const {x,y}=cam.worldToScreen(m),r=m.r*cam.zoom;
      const f=m.used?Math.max(0,1-(m.age-m.pulse)*2.6):Math.min(1,(2.65-m.age)*3);
      if(f<=0)continue;
      ctx.globalAlpha=f*.15;ctx.fillStyle=this.color;
      ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();
      ctx.globalAlpha=.9*f;ctx.lineWidth=4;ctx.strokeStyle=this.color;
      ctx.beginPath();ctx.arc(x,y,r,-Math.PI/2,tau*Math.min(1,m.age/.85)-Math.PI/2);ctx.stroke();
      if(m.used&&this.effect==="bolt"){
        ctx.lineWidth=f*9;ctx.strokeStyle="#fffad7";ctx.beginPath();
        ctx.moveTo(x+140,y-535);ctx.lineTo(x-26,y-195);ctx.lineTo(x+60,y-217);ctx.lineTo(x,y);ctx.stroke();
        ctx.strokeStyle=this.color;
      }else{
        for(let j=0;j<8;j++){
          const a=j*tau/8+t*.53;
          ctx.fillRect(x+Math.cos(a)*(r-10)-4,y+Math.sin(a)*(r-10)-4,8,8);
        }
      }
    }
    ctx.restore();
  }
  hud(ctx,g){
    if(!this.active||g.state!=="playing"||this.age>3.3||g.bossActive)return;
    ctx.save();ctx.globalAlpha=Math.min(1,(3.3-this.age)*3);
    frame(ctx,rect(557,180,806,74),"#110e1aed",this.color,16);
    text(ctx,this.name+"   ·   "+tips[this.effect],960,217,32,this.color,"center",true,766);
    ctx.restore();
  }
}
