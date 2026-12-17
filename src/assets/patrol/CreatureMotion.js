// Joint masks in the 155-unit reference cells. Each tuple describes a pivot,
// a clipping polygon and signed swing. The negative leg plants on the opposite beat.
const joints=[
 [[44,110,[9,109,60,106,55,149,8,149],.28],[113,112,[95,112,138,107,144,148,95,150],-.27]],
 [[51,114,[14,123,64,108,61,150,9,149],.3],[104,108,[87,101,118,109,106,152,72,152],-.34]],
 [[50,118,[14,121,62,111,57,148,11,148],.35],[110,119,[93,119,128,117,132,151,94,151],-.4]],
 [[83,110,[62,110,100,107,91,153,44,153],.33],[132,105,[120,103,145,102,155,147,134,150],-.31]],
 [[37,108,[8,107,54,104,34,145,4,145],.38],[111,113,[91,113,125,109,142,152,94,151],-.33]],
 [[55,65,[3,13,47,17,68,53,44,71,3,58],-.35],[75,64,[58,51,84,2,151,0,153,44,92,93,68,80],.47]],
 [[80,100,[67,96,95,97,71,146,38,147],.37],[137,102,[118,100,147,91,151,131,123,130],-.32]],
 [[43,102,[27,99,57,96,42,146,4,144],.34],[107,110,[96,103,127,110,112,150,76,152],-.34]],
 [[79,104,[64,97,92,107,68,150,44,149],.39],[134,109,[119,103,147,104,155,149,117,149],-.32]],
 [[90,97,[84,76,145,91,155,142,100,127],.24]],
 [[78,121,[61,120,95,116,105,148,48,148],.35],[131,102,[119,100,151,98,154,129,124,130],-.31]],
 [[44,118,[15,114,58,111,54,150,9,150],.34],[111,120,[97,114,134,116,145,149,93,149],-.27]],
 [[72,111,[55,109,90,110,81,150,43,150],.32],[116,114,[101,117,128,109,149,146,101,149],-.29]],
 [[72,118,[56,118,83,115,75,151,36,150],.42],[111,112,[95,110,124,110,112,139,84,139],-.38]],
 [[83,103,[69,102,103,104,88,149,44,151],.35],[34,108,[14,104,45,112,39,140,5,139],-.28]],
 [[50,115,[28,110,65,116,48,151,3,151],.35],[101,116,[89,111,117,114,133,152,91,153],-.32]]
];

const side=116, pad=12, extent=side+pad*2;
function pose(art,frame){
  const sheet=document.createElement("canvas");
  sheet.width=extent*2;
  sheet.height=extent;
  const ctx=sheet.getContext("2d");
  const phase=frame*Math.PI/4;
  ctx.translate(extent/2,extent/2);
  ctx.rotate((art.index===5 ? .034 : .061)*Math.sin(phase));
  ctx.translate(-side/2,-side/2);
  ctx.scale(side/155,side/155);
  const draw=()=>ctx.drawImage(art.sprite,0,0,155,155);
  draw();
  for(const [x,y,points,swing] of joints[art.kind]){
    const mask=new Path2D();
    for(let i=0;i<points.length;i+=2)mask.lineTo(points[i],points[i+1]);
    mask.closePath();
    ctx.save();
    ctx.globalCompositeOperation="destination-out";
    ctx.fill(mask);
    ctx.restore();
    ctx.save();
    ctx.translate(x,y);
    const angle=swing*Math.sin(phase);
    ctx.rotate(angle);
    // Lift the returning paw and keep the upper joint seated.
    const lift=art.index===5?0:Math.max(0,Math.cos(phase)*Math.sign(swing))*7;
    ctx.translate(-x,-y-lift);
    ctx.clip(mask);
    draw();
    ctx.restore();
  }
  ctx.setTransform(-1,0,0,1,extent*2,0);
  ctx.drawImage(sheet,0,0,extent,extent,0,0,extent,extent);
  return sheet;
}

// Build a maximum of eight shared frames per species. No per-actor canvases.
export function drawCreature(ctx,art,e,x,y,size){
  const air=art.index===5;
  const walk=e.isMoving??(Math.abs(e.velocity.x)+Math.abs(e.velocity.y)>12);
  const cycle=air?e.animTime*(art.kind===5?3.2:1.35):e.stride??e.animTime*2;
  const frame=Math.floor(cycle*8)%8;
  const moving=air||walk;
  const sprite=moving?(art.frames[frame]??=pose(art,frame)):art.sprite;
  const beat=Math.sin(cycle*Math.PI*2);
  const rise=air ? .14+.057*beat:walk ? .06*beat*beat:.012*Math.sin(e.animTime*4);
  const width=size*(moving?extent/side:1);
  const span=sprite.height;
  const sx=moving&&e.velocity.x>0?span:0;
  const left=x-width/2,top=y-width/2-size*(rise+.07);
  ctx.drawImage(sprite,sx,0,span,span,left,top,width,width);
  if(e.hitFlashTime>0){
    ctx.save();
    ctx.globalCompositeOperation="lighter";ctx.globalAlpha=.55;
    ctx.drawImage(sprite,sx,0,span,span,left,top,width,width);
    ctx.restore();
  }
}
