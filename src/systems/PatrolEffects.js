// The arc radius and position come from the same blade descriptors used by collisions.
function bladeArc(ctx, blade, center, evolved) {
  ctx.save();
  ctx.translate(center.x, center.y);
  ctx.rotate(blade.angle);
  if (blade.outer) ctx.scale(1,-1);
  ctx.globalCompositeOperation = "lighter";
  const r = blade.reach;
  for (let i=0;i<6;i++) {
    ctx.globalAlpha = 0.34 - i*0.05;
    ctx.strokeStyle = blade.outer ? "#ad8fff" : "#32ffe2";
    ctx.lineWidth = 14 - 2*i;
    ctx.beginPath();
    ctx.arc(0,0,r,-(i+1)*0.14,-i*0.14);
    ctx.stroke();
  }
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
  ctx.translate(r,0);
  const size = blade.radius * 1.8;
  ctx.beginPath();
  ctx.moveTo(0,-size);
  ctx.quadraticCurveTo(size*1.42,0,0,size);
  ctx.quadraticCurveTo(size*0.55,0,0,-size);
  ctx.fillStyle = blade.outer ? "#d6b4ff" : "#79ffdf";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#eefffc";
  ctx.stroke();
  ctx.rotate(Math.PI/4);
  ctx.fillStyle = evolved ? "#ffd369" : "#043f41";
  ctx.fillRect(-7,-7,14,14);
  ctx.strokeRect(-7,-7,14,14);
  ctx.restore();
}

function lightning(ctx, start, end, alpha, evolved) {
  const dx=end.x-start.x, dy=end.y-start.y;
  const length=Math.hypot(dx,dy);
  if (length>900) return;
  ctx.save();
  ctx.translate(start.x,start.y);
  ctx.rotate(Math.atan2(dy,dx));
  ctx.globalCompositeOperation="lighter";
  ctx.beginPath();
  ctx.moveTo(0,0);
  for(let i=1;i<9;i++) {
    const offset=Math.sin(i*14.1+end.x*0.4+alpha*4)*Math.min(21,length/6);
    ctx.lineTo(length*i/9,offset);
  }
  ctx.lineTo(length,0);
  ctx.lineJoin="round";
  for(const width of [22,9,3]) {
    ctx.lineWidth=width;
    ctx.globalAlpha=alpha*(width===22?0.23:0.95);
    ctx.strokeStyle=width===3?"#f1ffff":evolved?"#8a54ff":"#237aff";
    ctx.stroke();
  }
  ctx.fillStyle="#b8ffff";
  ctx.beginPath();
  ctx.arc(length,0,14*alpha,0,Math.PI*2);
  ctx.fill();
  ctx.restore();
}

function pulse(ctx, effect, point, alpha) {
  const evolved=effect.visualStyle==="divine";
  const radius=effect.radius*(1-0.86*alpha**4);
  ctx.save();
  ctx.translate(point.x,point.y);
  ctx.globalCompositeOperation="lighter";
  ctx.globalAlpha=alpha;
  const glow=ctx.createRadialGradient(0,0,0,0,0,radius);
  glow.addColorStop(0,"#ff4a1033");
  glow.addColorStop(0.77,"#ff510222");
  glow.addColorStop(1,evolved?"#ffa835bf":"#ff4316d0");
  ctx.fillStyle=glow;
  ctx.beginPath();
  ctx.arc(0,0,radius,0,Math.PI*2);
  ctx.fill();
  ctx.lineWidth=5;
  ctx.strokeStyle="#ffd077";
  ctx.stroke();
  ctx.rotate(alpha*0.55);
  for (let i=0;i<12;i++) {
    ctx.rotate(Math.PI/6);
    ctx.beginPath();
    ctx.arc(0,0,radius*0.88,0.04,0.46);
    ctx.lineWidth=evolved?6:2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(radius*0.77,0);
    ctx.quadraticCurveTo(radius,24,radius+22,-18);
    ctx.lineTo(radius,0);
    ctx.fillStyle=evolved?"#fff0a0":"#ff8317";
    ctx.fill();
  }
  ctx.restore();
}

export function drawPatrolEffects(ctx,system,player,camera) {
  const blades=system.getOrbitingBladeWeapon();
  if (blades) {
    const center=camera.worldToScreen(player.position);
    for (const blade of system.getOrbitingBladePositions(blades,player.position)) {
      bladeArc(ctx,blade,center,blades.isEvolution);
    }
  }
  for (const effect of system.visualEffects) {
    const alpha=effect.life/effect.maxLife;
    if (effect.type==="lightning") {
      lightning(ctx,camera.worldToScreen(effect.start),camera.worldToScreen(effect.end),alpha,effect.visualStyle==="thunder");
    } else if (effect.type==="pulse") {
      pulse(ctx,effect,camera.worldToScreen(effect.position),alpha);
    }
  }
}
