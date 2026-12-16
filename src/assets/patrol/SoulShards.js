// Cache cut crystal faces and the falloff of each halo together. No gradients,
// shadow blur or offscreen canvas allocation in a crowded pickup loop.
const colors={
  small:["#3edaff","#0061fb","#102261","#cbffff"],
  green:["#4effbc","#00b071","#03454a","#f1ffcf"],
  red:["#ff6883","#ea1538","#671153","#fff2bf"],
};
const crystals=new Map();
function crystal(tier) {
  if (crystals.has(tier)) return crystals.get(tier);
  const [bright,mid,dark,tip]=colors[tier]??colors.small;
  const image=document.createElement("canvas");
  image.width=image.height=128;
  const c=image.getContext("2d"); c.translate(64,64);
  const g=c.createRadialGradient(0,0,6,0,0,61);
  g.addColorStop(0,bright+"db");g.addColorStop(.4,mid+"85");g.addColorStop(1,mid+"00");
  c.fillStyle=g;c.fillRect(-64,-64,128,128);
  function face(fill,...points) {
    c.fillStyle=fill;c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.closePath();c.fill();
  }
  face("#08102c",0,-34,22,-9,16,15,0,35,-17,14,-22,-8);
  face(tip,0,-31,19,-8,13,13,0,31,-14,13,-19,-8);
  face(dark,0,-28,17,-8,11,12,0,28,-12,12,-17,-8);
  face(bright,0,-28,-17,-8,-7,-5);
  face(mid,0,-28,17,-8,7,-5);
  face(tip,0,-28,7,-5,-7,-5);
  face(mid,-17,-8,-7,-5,0,28,-12,12);
  face(bright,-7,-5,7,-5,0,28);
  face(tip,-7,-5,7,-5,-4,4);
  face(mid,17,-8,0,28,7,-5);
  face(bright,17,-8,11,12,0,28);
  face("#fff", -10,-24,-8,-13,1,-11,-8,-9,-10,1,-12,-9,-21,-11,-12,-13);
  crystals.set(tier,image);
  return image;
}

export function drawSoulShards(ctx,items,camera) {
  ctx.save();
  ctx.imageSmoothingEnabled=true;
  const busy=items.length>200;
  for(const gem of items) {
    if(gem.isDead)continue;
    const x=(gem.position.x-camera.position.x)*camera.zoom;
    const y=(gem.position.y-camera.position.y)*camera.zoom-7+Math.sin(gem.animTime)*3;
    if(x< -60||y< -60||x>camera.width+60||y>camera.height+60)continue;
    const sheet=crystal(gem.tier);
    const size=(gem.radius*4.25+(gem.extraValues?9:0))*(.97+.066*Math.sin(gem.glowPhase));
    if(gem.isMagnetized && gem.velocity) {
      const k=Math.min(.057,105/Math.max(1,Math.hypot(gem.velocity.x,gem.velocity.y)));
      for(let i=busy?2:4;i>0;i--){
        const side=size*(.64-i*.11);
        ctx.globalAlpha=.54-i*.105;
        ctx.drawImage(sheet,x-gem.velocity.x*k*i*.25-side*.5,y-gem.velocity.y*k*i*.25-side*.5,side,side);
      }
      ctx.globalAlpha=1;
    }else{
      ctx.fillStyle="#0d092785";ctx.beginPath();ctx.ellipse(x,y+size*.32,size*.16,size*.052,0,0,Math.PI*2);ctx.fill();
    }
    ctx.drawImage(sheet,x-size*.5,y-size*.5,size,size);
    const glint=Math.sin(gem.animTime*.72+gem.glowPhase);
    if(glint>.79&&!gem.isMagnetized){
      const r=size*(glint-.79)*.8,px=x+size*.126,py=y-size*.16;
      ctx.fillStyle="#f4ffff";ctx.fillRect(px-1,py-r,2,r*2);ctx.fillRect(px-r*.64,py-1,r*1.28,2);
    }
  }
  ctx.restore();
}

// Scatter fragments of the painted silhouette. The lookup table makes the
// motion deterministic and keeps effects out of the simulation's RNG.
const drift=Array.from({length:121},(_,i)=>({
  dx:Math.sin(i*78.9)*.44,dy:Math.cos(i*27.4)*.38-.34,lag:(i*37%71)/270,
}));

export function scatterSprite(ctx,frame,enemy,x,y,size,life,index) {
  const sprite=frame.image ?? frame;
  const n=enemy.isBoss ? 11 : enemy.fragmentGrid;
  const sx=frame.sx ?? 0, sy=frame.sy ?? 0;
  const sw=(frame.sw ?? sprite.width)/n, sh=(frame.sh ?? sprite.height)/n;
  const step=size/n;
  const flip=frame.flipHorizontal || ((index===3||index===4||index===7) && enemy.velocity.x>0);
  const offset=Math.abs(Math.floor(enemy.position.x+enemy.position.y))%drift.length;
  const t=1-life;
  ctx.save();ctx.imageSmoothingEnabled=true;
  ctx.translate(x,y-(index==null?0:size*.11));
  if(flip) ctx.scale(-1,1);
  const alpha=ctx.globalAlpha;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++) {
    const seed=drift[(offset+i+j*n)%drift.length];
    const f=Math.max(0,Math.min(1,(t-seed.lag)/(1-seed.lag)));
    const dx=(i+.5)/n-.5,dy=(j+.5)/n-.5;
    const px=(dx+f*(dx*.86+seed.dx))*size;
    const py=(dy+f*(dy*.54+seed.dy)-f*f*.24)*size;
    const side=(step+.6)*(1-f**1.35);
    ctx.globalAlpha=alpha*(1-f*f);
    ctx.drawImage(sprite,sx+i*sw,sy+j*sh,sw,sh,px-side/2,py-side/2,side,side);
    if(f>.28 && (i+j*2)%3===0){
      ctx.fillStyle=enemy.guardian?.color??"#ffe9a7";
      const r=Math.min(6,step*.38)*(1-f);
      ctx.fillRect(px-r,py-r,r*2,r*2);
      if (n>3) ctx.fillRect(px-r*.4,py-r*2,r*.8,r*4);
    }
  }
  ctx.restore();
}
