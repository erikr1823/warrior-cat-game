function shadow(ctx, y = 12, rx = 12, ry = 4) {
  ctx.fillStyle = "rgba(10, 12, 16, 0.22)";
  ctx.beginPath();
  ctx.ellipse(0, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawBanner(ctx, variant) {
  ctx.fillRect(-2, 10, 4, 18);
  const colors = ["#8a2838", "#284878", "#786028"];
  ctx.fillStyle = colors[variant % colors.length];
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(18, -8 + (variant % 2));
  ctx.lineTo(0, 4);
  ctx.lineTo(-18, -8 - (variant % 2));
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#ffd27e";
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawBrokenShield(ctx, variant) {
  shadow(ctx);
  ctx.fillStyle = variant % 2 === 0 ? "#686e78" : "#5a6068";
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(14, -4);
  ctx.lineTo(8, 14);
  ctx.lineTo(-8, 10);
  ctx.lineTo(-12, -6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#ffd27e";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-4, -8);
  ctx.lineTo(6, 4);
  ctx.stroke();
}

function drawStoneColumn(ctx, variant) {
  shadow(ctx, 16, 10, 4);
  ctx.fillStyle = variant % 2 === 0 ? "#8a9098" : "#767c84";
  ctx.fillRect(-8, -18, 16, 34);
  ctx.fillRect(-12, -20, 24, 6);
  ctx.fillRect(-10, 12, 20, 6);
}

function drawStatue(ctx, variant) {
  shadow(ctx, 14);
  ctx.fillStyle = variant % 2 === 0 ? "#8a9098" : "#7a8088";
  ctx.fillRect(-8, -2, 16, 16);
  ctx.beginPath();
  ctx.arc(0, -10, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-12, 14, 24, 4);
}

function drawCrackedStone(ctx, variant) {
  shadow(ctx);
  ctx.fillStyle = "#686e78";
  ctx.beginPath();
  ctx.moveTo(-14, 8);
  ctx.lineTo(-8, -10);
  ctx.lineTo(10, -8);
  ctx.lineTo(14, 6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#3a4048";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-4, -6);
  ctx.lineTo(2, 4);
  ctx.lineTo(8, -2);
  ctx.stroke();
}

function drawMushroom(ctx, variant) {
  shadow(ctx, 10, 10, 3);
  ctx.fillStyle = "#d8cbb0";
  ctx.fillRect(-3, 0, 6, 12);
  ctx.fillStyle = variant % 2 === 0 ? "#6a9848" : "#8a5848";
  ctx.beginPath();
  ctx.arc(0, -2, 12 + (variant % 3), Math.PI, 0);
  ctx.fill();
}

function drawStump(ctx, variant) {
  shadow(ctx, 12, 14, 5);
  ctx.fillStyle = "#5a4030";
  ctx.fillRect(-12, -2, 24, 14);
  ctx.fillStyle = "#6a5040";
  ctx.beginPath();
  ctx.ellipse(0, -2, 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawFlowers(ctx, variant) {
  shadow(ctx, 10, 12, 3);
  const colors = ["#ff88aa", "#ffd27e", "#88ddff", "#c8ff88"];
  for (let i = 0; i < 4; i += 1) {
    ctx.fillStyle = colors[(variant + i) % colors.length];
    ctx.beginPath();
    ctx.arc(-9 + i * 6, -2 + (i % 2) * 3, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "#4a6838";
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(-6 + i * 6, 6);
    ctx.lineTo(-6 + i * 6, -6);
    ctx.stroke();
  }
}

function drawBush(ctx, variant) {
  shadow(ctx, 12, 16, 6);
  ctx.fillStyle = variant % 2 === 0 ? "#4a7838" : "#3a6830";
  ctx.beginPath();
  ctx.arc(-8, 0, 10, 0, Math.PI * 2);
  ctx.arc(8, 0, 10, 0, Math.PI * 2);
  ctx.arc(0, -6, 12, 0, Math.PI * 2);
  ctx.fill();
}

function drawRoots(ctx, variant) {
  shadow(ctx, 10, 14, 4);
  ctx.strokeStyle = "#5a4030";
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(-8 + i * 8, 8);
    ctx.quadraticCurveTo(-12 + i * 10, -4, -4 + i * 6, -10 - (variant % 2));
    ctx.stroke();
  }
}

function drawDarkTree(ctx, variant) {
  shadow(ctx, 14, 12, 5);
  ctx.fillStyle = "#3a2818";
  ctx.fillRect(-4, -4, 8, 22);
  ctx.fillStyle = variant % 2 === 0 ? "#1a2830" : "#142028";
  ctx.beginPath();
  ctx.moveTo(0, -28);
  ctx.lineTo(18, 4);
  ctx.lineTo(-18, 4);
  ctx.closePath();
  ctx.fill();
}

function drawBlueMushroom(ctx, variant) {
  shadow(ctx, 10, 10, 3);
  ctx.fillStyle = "#c8d8e8";
  ctx.fillRect(-2, 0, 4, 10);
  ctx.fillStyle = variant % 2 === 0 ? "#4888c8" : "#68a8e8";
  ctx.beginPath();
  ctx.arc(0, -2, 10, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = "rgba(180,220,255,0.5)";
  ctx.beginPath();
  ctx.arc(-3, -6, 2, 0, Math.PI * 2);
  ctx.fill();
}

function drawFireflies(ctx, variant) {
  shadow(ctx, 10, 14, 3);
  for (let i = 0; i < 5; i += 1) {
    const x = -12 + ((variant + i * 7) % 24);
    const y = -8 + ((variant + i * 5) % 16);
    ctx.fillStyle = "rgba(255,240,120,0.85)";
    ctx.beginPath();
    ctx.arc(x, y, 2 + (i % 2), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGlowingPlant(ctx, variant) {
  shadow(ctx, 10, 10, 3);
  ctx.strokeStyle = "#68c888";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.quadraticCurveTo(8, -8, 0, -18);
  ctx.quadraticCurveTo(-8, -8, 0, 8);
  ctx.stroke();
  ctx.fillStyle = "rgba(120,255,180,0.45)";
  ctx.beginPath();
  ctx.arc(0, -10, 8, 0, Math.PI * 2);
  ctx.fill();
}

function drawOldLantern(ctx, variant) {
  shadow(ctx, 12, 8, 3);
  ctx.fillStyle = "#5a4030";
  ctx.fillRect(-1, -14, 2, 8);
  ctx.fillStyle = variant % 2 === 0 ? "#486878" : "#3a5058";
  ctx.fillRect(-8, -6, 16, 18);
  ctx.fillStyle = "rgba(255,220,120,0.75)";
  ctx.fillRect(-6, -4, 12, 12);
}

function drawCoffin(ctx, variant) {
  shadow(ctx, 14, 16, 5);
  ctx.fillStyle = variant % 2 === 0 ? "#4a3428" : "#3a281c";
  ctx.beginPath();
  ctx.moveTo(-16, 10);
  ctx.lineTo(-10, -6);
  ctx.lineTo(10, -6);
  ctx.lineTo(16, 10);
  ctx.closePath();
  ctx.fill();
}

function drawSkullPile(ctx, variant) {
  shadow(ctx, 12, 14, 4);
  ctx.fillStyle = "#d8d0c8";
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(-8 + i * 8, -2 + (i % 2), 6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCandle(ctx, variant) {
  shadow(ctx, 12, 8, 3);
  ctx.fillStyle = "#c8b090";
  ctx.fillRect(-3, -2, 6, 14);
  ctx.fillStyle = variant % 2 === 0 ? "#ffd27e" : "#ffb86a";
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.quadraticCurveTo(4, -14, 0, -18);
  ctx.quadraticCurveTo(-4, -14, 0, -8);
  ctx.fill();
}

function drawChain(ctx, variant) {
  shadow(ctx, 12, 8, 3);
  ctx.strokeStyle = "#686e78";
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.arc(0, -14 + i * 7 + (variant % 2), 4, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawCrackedGrave(ctx, variant) {
  drawGrave(ctx, variant);
  ctx.strokeStyle = "#3a4048";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-6, -4);
  ctx.lineTo(0, 6);
  ctx.lineTo(8, -2);
  ctx.stroke();
}

function drawGrave(ctx, variant) {
  shadow(ctx, 14, 14, 4);
  ctx.fillStyle = variant % 2 === 0 ? "#686e78" : "#5a6068";
  ctx.fillRect(-12, 0, 24, 14);
  ctx.beginPath();
  ctx.arc(0, 0, 12, Math.PI, 0);
  ctx.fill();
}

function drawDeadTree(ctx, variant) {
  shadow(ctx, 14, 10, 4);
  ctx.strokeStyle = "#3a3028";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 12);
  ctx.lineTo(0, -16);
  ctx.moveTo(0, -8);
  ctx.lineTo(-12, -18 + (variant % 3));
  ctx.moveTo(0, -4);
  ctx.lineTo(12, -14);
  ctx.stroke();
}

function drawBonePile(ctx, variant) {
  shadow(ctx, 12, 12, 4);
  ctx.strokeStyle = "#d8cbb8";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-10, 4);
  ctx.lineTo(10, -2);
  ctx.moveTo(-6, -4);
  ctx.lineTo(8, 6);
  ctx.stroke();
}

function drawMoonStone(ctx, variant) {
  shadow(ctx, 12, 12, 4);
  ctx.fillStyle = "#8898b8";
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(200,220,255,0.45)";
  ctx.beginPath();
  ctx.arc(-4, -4, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawCursedFlower(ctx, variant) {
  shadow(ctx, 10, 10, 3);
  ctx.strokeStyle = "#4a3848";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.lineTo(0, -6);
  ctx.stroke();
  ctx.fillStyle = variant % 2 === 0 ? "#8848a8" : "#683878";
  for (let i = 0; i < 5; i += 1) {
    const angle = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(angle) * 6, -8 + Math.sin(angle) * 6, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRedCrystal(ctx, variant) {
  shadow(ctx, 10, 10, 3);
  ctx.fillStyle = variant % 2 === 0 ? "#c83848" : "#a82838";
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(10, 8);
  ctx.lineTo(0, 2);
  ctx.lineTo(-10, 8);
  ctx.closePath();
  ctx.fill();
}

function drawBrokenRune(ctx, variant) {
  shadow(ctx, 12, 12, 4);
  ctx.fillStyle = "#484058";
  ctx.fillRect(-10, -10, 20, 20);
  ctx.strokeStyle = "#ff7868";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-6, -6);
  ctx.lineTo(6, 6);
  ctx.moveTo(6, -6);
  ctx.lineTo(-6, 6);
  ctx.stroke();
}

function drawAshPile(ctx, variant) {
  shadow(ctx, 10, 14, 5);
  ctx.fillStyle = "#3a3838";
  ctx.beginPath();
  ctx.ellipse(0, 2, 14, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(120,120,120,0.35)";
  for (let i = 0; i < 4; i += 1) {
    ctx.fillRect(-10 + i * 5, -4 + (variant + i) % 3, 2, 2);
  }
}

function drawCursedCandle(ctx, variant) {
  drawCandle(ctx, variant);
  ctx.fillStyle = "rgba(180, 64, 255, 0.35)";
  ctx.beginPath();
  ctx.arc(0, -12, 10, 0, Math.PI * 2);
  ctx.fill();
}

function drawRuinWall(ctx, variant) {
  shadow(ctx, 14, 16, 5);
  ctx.fillStyle = "#4f555e";
  ctx.fillRect(-16, -8, 10, 20);
  ctx.fillRect(-2, -12, 14, 24);
  ctx.fillStyle = "#686f78";
  ctx.fillRect(10, 0, 8, 12);
}

function drawBookshelf(ctx, variant) {
  shadow(ctx, 16, 16, 4);
  ctx.fillStyle = "#5a4030";
  ctx.fillRect(-16, -12, 32, 28);
  const bookColors = ["#8a2838", "#284878", "#487838", "#786028"];
  for (let i = 0; i < 4; i += 1) {
    ctx.fillStyle = bookColors[(variant + i) % bookColors.length];
    ctx.fillRect(-12 + i * 7, -6 + (i % 2) * 10, 5, 8);
  }
}

function drawScrollPile(ctx, variant) {
  shadow(ctx, 12, 14, 4);
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = i === 0 ? "#d8c8a0" : "#c0b088";
    ctx.beginPath();
    ctx.ellipse(-8 + i * 8, 4 - i * 2, 8, 4, (variant + i) * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawInkPot(ctx, variant) {
  shadow(ctx, 12, 10, 4);
  ctx.fillStyle = variant % 2 === 0 ? "#283048" : "#202838";
  ctx.beginPath();
  ctx.moveTo(-10, 8);
  ctx.lineTo(-6, -6);
  ctx.lineTo(6, -6);
  ctx.lineTo(10, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#101820";
  ctx.fillRect(-4, -2, 8, 6);
}

function drawGlowingBook(ctx, variant) {
  shadow(ctx, 12, 12, 4);
  ctx.fillStyle = "#8a2838";
  ctx.fillRect(-10, -8, 20, 16);
  ctx.fillStyle = "rgba(255,220,120,0.45)";
  ctx.fillRect(-8, -6, 16, 12);
}

function drawDeskDebris(ctx, variant) {
  shadow(ctx, 12, 16, 5);
  ctx.fillStyle = "#5a4030";
  ctx.fillRect(-14, 0, 28, 8);
  ctx.fillStyle = "#786048";
  ctx.fillRect(-8 + (variant % 3), -8, 6, 8);
  ctx.fillRect(4, -6, 8, 4);
}

function drawRock(ctx, variant) {
  drawCrackedStone(ctx, variant);
}

function drawBone(ctx, variant) {
  drawBonePile(ctx, variant);
}

function drawGrassPatch(ctx, variant) {
  drawFlowers(ctx, variant);
}

function drawRuin(ctx, variant) {
  drawRuinWall(ctx, variant);
}

function drawIceCrystal(ctx, variant) {
  ctx.fillStyle = variant % 2 === 0 ? "#b8e4ff" : "#d8f0ff";
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(8, 8);
  ctx.lineTo(0, 2);
  ctx.lineTo(-8, 8);
  ctx.closePath();
  ctx.fill();
}

function drawLavaCrack(ctx, variant) {
  drawAshPile(ctx, variant);
  ctx.strokeStyle = "rgba(255,120,40,0.8)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-10, 0);
  ctx.lineTo(0, -4);
  ctx.lineTo(10, 2);
  ctx.stroke();
}

function drawBarrelCrate(ctx, variant) {
  shadow(ctx, 14, 12, 4);
  if (variant % 2 === 0) {
    ctx.fillStyle = "#6a5038";
    ctx.beginPath();
    ctx.ellipse(0, 2, 12, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#4a3828";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12, -2);
    ctx.lineTo(12, -2);
    ctx.moveTo(-12, 6);
    ctx.lineTo(12, 6);
    ctx.stroke();
  } else {
    ctx.fillStyle = "#786048";
    ctx.fillRect(-12, -6, 24, 18);
    ctx.strokeStyle = "#5a4030";
    ctx.lineWidth = 2;
    ctx.strokeRect(-12, -6, 24, 18);
    ctx.beginPath();
    ctx.moveTo(-12, 2);
    ctx.lineTo(12, 2);
    ctx.stroke();
  }
}

function drawWallRubble(ctx, variant) {
  shadow(ctx, 12, 16, 5);
  const shades = ["#686e78", "#5a6068", "#787e88"];
  for (let i = 0; i < 4; i += 1) {
    ctx.fillStyle = shades[(variant + i) % shades.length];
    ctx.beginPath();
    ctx.moveTo(-14 + i * 7, 8);
    ctx.lineTo(-10 + i * 8, -4 - (i % 2) * 3);
    ctx.lineTo(-4 + i * 7, 6);
    ctx.closePath();
    ctx.fill();
  }
}

function drawBrokenPillar(ctx, variant) {
  shadow(ctx, 14, 12, 4);
  ctx.fillStyle = variant % 2 === 0 ? "#8a9098" : "#767c84";
  ctx.fillRect(-7, -8, 14, 22);
  ctx.fillRect(-10, -10, 20, 5);
  ctx.fillStyle = "#686e78";
  ctx.beginPath();
  ctx.moveTo(10, 4);
  ctx.lineTo(18, 10);
  ctx.lineTo(14, 14);
    ctx.lineTo(8, 8);
  ctx.closePath();
  ctx.fill();
}

function drawFallenLeaves(ctx, variant) {
  shadow(ctx, 10, 14, 3);
  const colors = ["#486838", "#688848", "#3a5840", "#788858"];
  for (let i = 0; i < 6; i += 1) {
    ctx.fillStyle = colors[(variant + i) % colors.length];
    ctx.save();
    ctx.translate(-10 + i * 4, -2 + (i % 3) * 3);
    ctx.rotate((variant + i) * 0.4);
    ctx.fillRect(-2, -1, 5, 3);
    ctx.restore();
  }
}

function drawScatteredPaper(ctx, variant) {
  shadow(ctx, 10, 12, 3);
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = i === 0 ? "#e8dcc0" : "#d8ccb0";
    ctx.save();
    ctx.translate(-6 + i * 6, 2 - i);
    ctx.rotate((variant + i) * 0.25);
    ctx.fillRect(-4, -3, 8, 6);
    ctx.restore();
  }
}

function drawScatteredBook(ctx, variant) {
  shadow(ctx, 10, 10, 3);
  const colors = ["#8a2838", "#284878", "#487838"];
  ctx.fillStyle = colors[variant % colors.length];
  ctx.fillRect(-8, -2, 16, 10);
  ctx.fillStyle = "#d8c8a0";
  ctx.fillRect(-6, 0, 12, 6);
}

function drawGraveDirt(ctx, variant) {
  shadow(ctx, 12, 14, 4);
  ctx.fillStyle = "rgba(48, 40, 32, 0.55)";
  ctx.beginPath();
  ctx.ellipse(0, 4, 16, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(32, 28, 24, 0.35)";
  for (let i = 0; i < 4; i += 1) {
    ctx.fillRect(-10 + i * 5, 0 + (variant + i) % 2, 3, 2);
  }
}

function drawSnowPatch(ctx, variant) {
  ctx.fillStyle = "rgba(220, 236, 248, 0.72)";
  ctx.beginPath();
  ctx.ellipse(0, 2, 14 + (variant % 3), 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
  ctx.beginPath();
  ctx.ellipse(-4, -2, 6, 4, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawIceCrack(ctx, variant) {
  ctx.strokeStyle = "rgba(180, 220, 255, 0.65)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-12, 2);
  ctx.lineTo(-4, -2);
  ctx.lineTo(4, 4);
  ctx.lineTo(12, -4);
  ctx.stroke();
  ctx.strokeStyle = "rgba(140, 190, 230, 0.4)";
  ctx.beginPath();
  ctx.moveTo(-6, 6);
  ctx.lineTo(0, -6);
  ctx.lineTo(8, 2);
  ctx.stroke();
}

function drawFrozenBone(ctx, variant) {
  shadow(ctx, 10, 10, 3);
  ctx.strokeStyle = "#c8d8e8";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-10, 4);
  ctx.lineTo(10, -2);
  ctx.stroke();
  ctx.fillStyle = "rgba(180, 220, 255, 0.35)";
  ctx.fillRect(-4, -4, 8, 8);
}

function drawSnowMound(ctx, variant) {
  shadow(ctx, 12, 16, 5);
  ctx.fillStyle = "#d8e8f4";
  ctx.beginPath();
  ctx.ellipse(0, 2, 16 + (variant % 2), 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
  ctx.beginPath();
  ctx.ellipse(-6, -2, 8, 5, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawTombstone(ctx, variant) {
  shadow(ctx, 14, 12, 4);
  ctx.fillStyle = variant % 2 === 0 ? "#686e78" : "#5a6068";
  ctx.fillRect(-8, -2, 16, 16);
  ctx.beginPath();
  ctx.arc(0, -2, 8, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = "rgba(40, 44, 52, 0.5)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-3, 2);
  ctx.lineTo(3, 8);
  ctx.stroke();
}

function drawFence(ctx, variant) {
  shadow(ctx, 12, 14, 4);
  ctx.strokeStyle = "#4a4038";
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(-12 + i * 12, 10);
    ctx.lineTo(-12 + i * 12, -10 - (variant % 2));
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(-14, -4);
  ctx.lineTo(14, -4);
  ctx.moveTo(-14, 4);
  ctx.lineTo(14, 4);
  ctx.stroke();
}

function drawBrazier(ctx, variant) {
  shadow(ctx, 14, 10, 4);
  ctx.fillStyle = "#686e78";
  ctx.fillRect(-8, 0, 16, 12);
  ctx.fillRect(-10, 10, 20, 4);
  ctx.fillStyle = variant % 2 === 0 ? "#ff9040" : "#ffb060";
  ctx.beginPath();
  ctx.moveTo(-6, -2);
  ctx.quadraticCurveTo(0, -18, 6, -2);
  ctx.quadraticCurveTo(0, -8, -6, -2);
  ctx.fill();
}

function drawWeedTuft(ctx, variant) {
  shadow(ctx, 10, 10, 3);
  ctx.strokeStyle = "#4a6838";
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(-6 + i * 4, 6);
    ctx.quadraticCurveTo(-8 + i * 5, -4, -4 + i * 4, -10 - (variant % 2));
    ctx.stroke();
  }
}

function drawMoonlitRock(ctx, variant) {
  shadow(ctx, 12, 12, 4);
  ctx.fillStyle = "#3a4850";
  ctx.beginPath();
  ctx.moveTo(-12, 8);
  ctx.lineTo(-6, -6);
  ctx.lineTo(8, -4);
  ctx.lineTo(12, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(120,180,220,0.25)";
  ctx.beginPath();
  ctx.arc(-2, -2, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawChapel(ctx, variant) {
  shadow(ctx, 18, 20, 6);
  ctx.fillStyle = "#686e78";
  ctx.fillRect(-18, -8, 36, 24);
  ctx.beginPath();
  ctx.moveTo(-20, -8);
  ctx.lineTo(0, -24);
  ctx.lineTo(20, -8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ffd27e";
  ctx.fillRect(-2, -18, 4, 8);
}

function drawFallenLog(ctx, variant) {
  shadow(ctx, 12, 18, 5);
  ctx.fillStyle = variant % 2 === 0 ? "#5a4030" : "#4a3428";
  ctx.save();
  ctx.rotate((variant % 3) * 0.25 - 0.2);
  ctx.fillRect(-18, -4, 36, 8);
  ctx.fillStyle = "#6a5040";
  ctx.beginPath();
  ctx.ellipse(-18, 0, 4, 6, 0, 0, Math.PI * 2);
  ctx.ellipse(18, 0, 4, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLeafPile(ctx, variant) {
  shadow(ctx, 10, 16, 4);
  const colors = ["#5a7038", "#486830", "#687848", "#3a5028"];
  for (let i = 0; i < 8; i += 1) {
    ctx.fillStyle = colors[(variant + i) % colors.length];
    ctx.beginPath();
    ctx.ellipse(-10 + (i % 4) * 6, -2 + Math.floor(i / 4) * 5, 5, 3, (variant + i) * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDeadBranch(ctx, variant) {
  shadow(ctx, 10, 14, 3);
  ctx.strokeStyle = "#4a3828";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-14, 6);
  ctx.lineTo(4, -8);
  ctx.lineTo(12 + (variant % 2) * 2, -14);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(2, -6);
  ctx.lineTo(10, -2);
  ctx.moveTo(-2, -10);
  ctx.lineTo(-8, -14);
  ctx.stroke();
}

function drawTwistedRoots(ctx, variant) {
  shadow(ctx, 10, 16, 4);
  ctx.strokeStyle = "#3a2818";
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(-6 + i * 4, 10);
    ctx.bezierCurveTo(
      -14 + i * 8,
      -2,
      10 - i * 6,
      -14 - (variant % 2),
      4 + i * 3,
      -18,
    );
    ctx.stroke();
  }
}

function drawGlowingEyes(ctx, variant) {
  shadow(ctx, 10, 12, 3);
  ctx.fillStyle = "rgba(18, 24, 32, 0.55)";
  ctx.beginPath();
  ctx.ellipse(0, 0, 14, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  const pulse = 0.65 + (variant % 3) * 0.1;
  ctx.fillStyle = `rgba(180, 255, 140, ${pulse})`;
  ctx.beginPath();
  ctx.arc(-5, -1, 2.2, 0, Math.PI * 2);
  ctx.arc(5, -1, 2.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawFogMist(ctx, variant) {
  for (let layer = 0; layer < 3; layer += 1) {
    ctx.fillStyle = `rgba(170, 185, 210, ${0.05 + layer * 0.04})`;
    ctx.beginPath();
    ctx.ellipse(layer * 4 - 4, layer * 2, 16 + layer * 6, 8 + layer * 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSnowdrift(ctx, variant) {
  shadow(ctx, 10, 18, 5);
  ctx.fillStyle = "rgba(230, 242, 255, 0.88)";
  ctx.beginPath();
  ctx.ellipse(0, 2, 18 + (variant % 3) * 2, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(200, 220, 240, 0.45)";
  ctx.beginPath();
  ctx.ellipse(-6, 0, 8, 4, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawFrozenRock(ctx, variant) {
  shadow(ctx, 12, 14, 4);
  ctx.fillStyle = variant % 2 === 0 ? "#7a8898" : "#687888";
  ctx.beginPath();
  ctx.moveTo(-12, 8);
  ctx.lineTo(-6, -10);
  ctx.lineTo(8, -8);
  ctx.lineTo(14, 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(180, 220, 255, 0.35)";
  ctx.fillRect(-4, -6, 8, 10);
}

function drawPaleGrass(ctx, variant) {
  shadow(ctx, 10, 12, 3);
  const colors = ["#b8c8a8", "#a8b898", "#c8d8b8"];
  for (let i = 0; i < 5; i += 1) {
    ctx.strokeStyle = colors[(variant + i) % colors.length];
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8 + i * 4, 8);
    ctx.quadraticCurveTo(-6 + i * 4, -4 - (i % 2) * 2, -4 + i * 4, -10 - (variant % 2));
    ctx.stroke();
  }
}

function drawReeds(ctx, variant) {
  shadow(ctx, 12, 10, 3);
  for (let i = 0; i < 5; i += 1) {
    ctx.strokeStyle = i % 2 === 0 ? "#4a6840" : "#3a5838";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8 + i * 4, 10);
    ctx.quadraticCurveTo(-6 + i * 4 + (variant % 2), -8, -4 + i * 4, -18 - (i % 2) * 3);
    ctx.stroke();
  }
}

function drawLilyPad(ctx, variant) {
  shadow(ctx, 10, 14, 3);
  ctx.fillStyle = variant % 2 === 0 ? "#3a6848" : "#2a5838";
  ctx.beginPath();
  ctx.ellipse(-6, 2, 8, 5, -0.2, 0, Math.PI * 2);
  ctx.ellipse(6, 0, 7, 4, 0.3, 0, Math.PI * 2);
  ctx.fill();
  if (variant % 3 === 0) {
    ctx.fillStyle = "#e8a0c0";
    ctx.beginPath();
    ctx.arc(0, -2, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMossClump(ctx, variant) {
  shadow(ctx, 10, 12, 3);
  ctx.fillStyle = "#4a6038";
  ctx.beginPath();
  ctx.ellipse(0, 0, 12, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = variant % 2 === 0 ? "#5a7848" : "#3a5030";
  ctx.beginPath();
  ctx.arc(-5, -2, 6, 0, Math.PI * 2);
  ctx.arc(6, 0, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawEmber(ctx, variant) {
  shadow(ctx, 10, 8, 2);
  const glow = 0.5 + (variant % 4) * 0.12;
  ctx.fillStyle = `rgba(255, 120, 40, ${glow})`;
  ctx.beginPath();
  ctx.arc(0, -2, 4 + (variant % 2), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(255, 200, 80, ${glow * 0.6})`;
  ctx.beginPath();
  ctx.arc(0, -4, 2, 0, Math.PI * 2);
  ctx.fill();
}

function drawBurntTree(ctx, variant) {
  shadow(ctx, 14, 10, 4);
  ctx.fillStyle = "#2a2018";
  ctx.fillRect(-3, -2, 6, 20);
  ctx.fillStyle = "#1a1410";
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(10, 2);
  ctx.lineTo(-10, 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#ff6a28";
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-4, 0);
  ctx.lineTo(2, -8);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawPathStone(ctx, variant) {
  shadow(ctx, 10, 14, 3);
  ctx.fillStyle = variant % 2 === 0 ? "#7a8088" : "#686e78";
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.ellipse(-8 + i * 8, 2 + (i % 2), 5, 4, (variant + i) * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBrokenStatue(ctx, variant) {
  shadow(ctx, 14);
  ctx.fillStyle = "#6a7078";
  ctx.fillRect(-6, 4, 10, 12);
  ctx.beginPath();
  ctx.arc(-1, -4, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#5a6068";
  ctx.fillRect(8, 8, 8, 6);
  ctx.beginPath();
  ctx.arc(12, 4, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawSwampCluster(ctx, variant) {
  drawClusterAt(ctx, variant, [
    { type: "reeds", x: -10, y: 4, scale: 0.9 },
    { type: "lilyPad", x: 8, y: 8, scale: 0.85 },
    { type: "mossClump", x: 0, y: 10, scale: 0.8 },
  ]);
}

function drawForestUndergrowthCluster(ctx, variant) {
  drawClusterAt(ctx, variant, [
    { type: "bush", x: -8, y: 2, scale: 0.75 },
    { type: "flowers", x: 6, y: 6, scale: 0.7 },
    { type: "mushroom", x: -2, y: 8, scale: 0.65 },
  ]);
}

function drawEmberCluster(ctx, variant) {
  drawClusterAt(ctx, variant, [
    { type: "burntTree", x: -6, y: 0, scale: 0.55 },
    { type: "ashPile", x: 10, y: 8, scale: 0.7 },
    { type: "ember", x: 4, y: 10, scale: 0.9 },
  ]);
}

function drawRuinsPathCluster(ctx, variant) {
  drawClusterAt(ctx, variant, [
    { type: "pathStone", x: 0, y: 8, scale: 0.85 },
    { type: "crackedStone", x: -12, y: 4, scale: 0.75 },
    { type: "wallRubble", x: 12, y: 6, scale: 0.7 },
  ]);
}

function drawClusterAt(ctx, variant, items) {
  for (const item of items) {
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.scale(item.scale ?? 1, item.scale ?? 1);
    if (item.rotate) {
      ctx.rotate(item.rotate);
    }
    const draw = DECORATION_DRAWERS[item.type] ?? drawCrackedStone;
    draw(ctx, variant + (item.offset ?? 0));
    ctx.restore();
  }
}

function drawPillarCluster(ctx, variant) {
  drawClusterAt(ctx, variant, [
    { type: "stoneColumn", x: -28, y: 0, scale: 0.9 },
    { type: "brokenPillar", x: 8, y: 6, scale: 0.85 },
    { type: "wallRubble", x: 24, y: 10, scale: 0.75 },
  ]);
}

function drawRuinWallCluster(ctx, variant) {
  drawClusterAt(ctx, variant, [
    { type: "ruinWall", x: -20, y: 0, scale: 1.05 },
    { type: "wallRubble", x: 18, y: 8, scale: 0.9 },
    { type: "crackedStone", x: -8, y: 14, scale: 0.8 },
  ]);
}

function drawGraveCluster(ctx, variant) {
  drawClusterAt(ctx, variant, [
    { type: "tombstone", x: -18, y: 0, scale: 0.95 },
    { type: "grave", x: 6, y: 4, scale: 0.85 },
    { type: "graveDirt", x: -4, y: 12, scale: 0.9 },
    { type: "skullPile", x: 22, y: 8, scale: 0.75 },
  ]);
}

function drawDeadTreeCluster(ctx, variant) {
  drawClusterAt(ctx, variant, [
    { type: "deadTree", x: -12, y: 0, scale: 1.05 },
    { type: "deadTree", x: 20, y: 6, scale: 0.8, rotate: 0.15 },
    { type: "fallenLeaves", x: 0, y: 14, scale: 0.85 },
  ]);
}

function drawArchiveShelfCluster(ctx, variant) {
  drawClusterAt(ctx, variant, [
    { type: "bookshelf", x: -16, y: 0, scale: 1.1 },
    { type: "scatteredBook", x: 18, y: 10, scale: 0.9 },
    { type: "scatteredPaper", x: 8, y: 14, scale: 0.85 },
    { type: "candle", x: 28, y: 4, scale: 0.8 },
  ]);
}

function drawFrozenRuinCluster(ctx, variant) {
  drawClusterAt(ctx, variant, [
    { type: "brokenPillar", x: -16, y: 0, scale: 0.95 },
    { type: "snowMound", x: 10, y: 10, scale: 0.9 },
    { type: "frozenBone", x: 22, y: 6, scale: 0.85 },
    { type: "iceCrack", x: -4, y: 14, scale: 1.1 },
  ]);
}

function drawMoonlitRootCluster(ctx, variant) {
  drawClusterAt(ctx, variant, [
    { type: "darkTree", x: -14, y: -4, scale: 1.05 },
    { type: "roots", x: 8, y: 10, scale: 1.1 },
    { type: "blueMushroom", x: 22, y: 8, scale: 0.9 },
    { type: "fallenLeaves", x: -2, y: 14, scale: 0.85 },
  ]);
}

function drawIceCrystalCluster(ctx, variant) {
  drawClusterAt(ctx, variant, [
    { type: "iceCrystal", x: -10, y: 0, scale: 1.1 },
    { type: "iceCrystal", x: 8, y: 4, scale: 0.85, offset: 2 },
    { type: "snowMound", x: 18, y: 10, scale: 0.8 },
  ]);
}

const CLUSTER_DRAWERS = {
  pillarCluster: drawPillarCluster,
  ruinWallCluster: drawRuinWallCluster,
  graveCluster: drawGraveCluster,
  deadTreeCluster: drawDeadTreeCluster,
  archiveShelfCluster: drawArchiveShelfCluster,
  frozenRuinCluster: drawFrozenRuinCluster,
  moonlitRootCluster: drawMoonlitRootCluster,
  iceCrystalCluster: drawIceCrystalCluster,
  swampCluster: drawSwampCluster,
  forestUndergrowthCluster: drawForestUndergrowthCluster,
  emberCluster: drawEmberCluster,
  ruinsPathCluster: drawRuinsPathCluster,
  courtyardRuinCluster: drawCourtyardRuinCluster,
  courtyardCampCluster: drawCourtyardCampCluster,
};

export function drawBiomeCluster(ctx, type, variant) {
  const draw = CLUSTER_DRAWERS[type];
  if (draw) {
    draw(ctx, variant);
    return;
  }
  drawRuinWallCluster(ctx, variant);
}

function drawFloorOverlayPatch(ctx, type, variant, tileSize) {
  const rand = (seed) => ((seed * 9301 + 49297) % 233280) / 233280;
  const v = variant >>> 0;

  switch (type) {
    case "courtyardCrack":
      ctx.strokeStyle = "rgba(24, 20, 16, 0.22)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(tileSize * 0.2, tileSize * 0.5);
      ctx.lineTo(tileSize * 0.45, tileSize * 0.35);
      ctx.lineTo(tileSize * 0.7, tileSize * 0.55);
      ctx.stroke();
      break;
    case "stain":
      ctx.fillStyle = `rgba(12, 14, 18, ${0.06 + rand(v) * 0.05})`;
      ctx.beginPath();
      ctx.ellipse(
        tileSize * (0.3 + rand(v + 1) * 0.4),
        tileSize * (0.3 + rand(v + 2) * 0.4),
        tileSize * (0.18 + rand(v + 3) * 0.12),
        tileSize * (0.12 + rand(v + 4) * 0.1),
        rand(v + 5) * Math.PI,
        0,
        Math.PI * 2,
      );
      ctx.fill();
      break;
    case "dirtPatch":
      ctx.fillStyle = "rgba(48, 38, 28, 0.2)";
      ctx.beginPath();
      ctx.ellipse(tileSize * 0.5, tileSize * 0.55, tileSize * 0.22, tileSize * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "leafScatter":
      for (let i = 0; i < 4; i += 1) {
        ctx.fillStyle = `rgba(${60 + (i % 2) * 20}, ${90 + (i % 3) * 10}, 48, 0.35)`;
        ctx.fillRect(
          tileSize * (0.15 + rand(v + i) * 0.6),
          tileSize * (0.2 + rand(v + i + 7) * 0.55),
          4,
          3,
        );
      }
      break;
    case "mossPatch":
      ctx.fillStyle = "rgba(58, 88, 48, 0.22)";
      ctx.beginPath();
      ctx.ellipse(tileSize * 0.42, tileSize * 0.48, tileSize * 0.2, tileSize * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "graveDirt":
      ctx.fillStyle = "rgba(40, 36, 32, 0.28)";
      ctx.beginPath();
      ctx.ellipse(tileSize * 0.5, tileSize * 0.6, tileSize * 0.24, tileSize * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "paperDebris":
      ctx.fillStyle = "rgba(220, 200, 160, 0.25)";
      ctx.fillRect(tileSize * 0.3, tileSize * 0.65, 6, 4);
      ctx.fillRect(tileSize * 0.55, tileSize * 0.72, 5, 3);
      break;
    case "warmStain":
      ctx.fillStyle = "rgba(120, 80, 40, 0.08)";
      ctx.beginPath();
      ctx.ellipse(tileSize * 0.5, tileSize * 0.5, tileSize * 0.28, tileSize * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "snowPatch":
      ctx.fillStyle = "rgba(220, 236, 248, 0.55)";
      ctx.beginPath();
      ctx.ellipse(tileSize * 0.48, tileSize * 0.52, tileSize * 0.26, tileSize * 0.18, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "iceCrack":
      ctx.strokeStyle = "rgba(160, 210, 240, 0.35)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(tileSize * 0.15, tileSize * 0.4);
      ctx.lineTo(tileSize * 0.55, tileSize * 0.3);
      ctx.lineTo(tileSize * 0.85, tileSize * 0.5);
      ctx.stroke();
      break;
    case "frostStain":
      ctx.fillStyle = "rgba(180, 210, 235, 0.12)";
      ctx.beginPath();
      ctx.ellipse(tileSize * 0.4, tileSize * 0.45, tileSize * 0.3, tileSize * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "weedSpeckle":
      ctx.fillStyle = "rgba(68, 96, 48, 0.35)";
      ctx.fillRect(tileSize * (0.2 + rand(v) * 0.5), tileSize * (0.55 + rand(v + 1) * 0.25), 3, 4);
      break;
    case "moonlitSpeckle":
      ctx.fillStyle = "rgba(120, 180, 220, 0.22)";
      ctx.beginPath();
      ctx.arc(tileSize * (0.3 + rand(v) * 0.4), tileSize * (0.35 + rand(v + 2) * 0.4), 2 + rand(v + 3) * 2, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "fogPatch":
      ctx.fillStyle = "rgba(180, 190, 210, 0.1)";
      ctx.beginPath();
      ctx.ellipse(tileSize * 0.5, tileSize * 0.55, tileSize * 0.28, tileSize * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "woodInlay":
      ctx.fillStyle = "rgba(74, 52, 34, 0.28)";
      ctx.fillRect(tileSize * 0.18, tileSize * 0.18, tileSize * 0.64, tileSize * 0.12);
      ctx.fillRect(tileSize * 0.18, tileSize * 0.72, tileSize * 0.64, tileSize * 0.1);
      break;
    case "arcaneRune":
      ctx.strokeStyle = "rgba(255, 200, 120, 0.16)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(tileSize * 0.5, tileSize * 0.5, tileSize * 0.18, 0, Math.PI * 2);
      ctx.moveTo(tileSize * 0.5, tileSize * 0.32);
      ctx.lineTo(tileSize * 0.5, tileSize * 0.68);
      ctx.moveTo(tileSize * 0.32, tileSize * 0.5);
      ctx.lineTo(tileSize * 0.68, tileSize * 0.5);
      ctx.stroke();
      break;
    case "puddle":
      ctx.fillStyle = "rgba(60, 90, 110, 0.22)";
      ctx.beginPath();
      ctx.ellipse(tileSize * 0.5, tileSize * 0.58, tileSize * 0.22, tileSize * 0.12, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "mudPatch":
      ctx.fillStyle = "rgba(52, 40, 28, 0.28)";
      ctx.beginPath();
      ctx.ellipse(tileSize * 0.48, tileSize * 0.55, tileSize * 0.24, tileSize * 0.15, 0.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "oldPath":
      ctx.fillStyle = "rgba(90, 82, 68, 0.18)";
      ctx.fillRect(tileSize * 0.2, tileSize * 0.42, tileSize * 0.6, tileSize * 0.14);
      break;
    case "crackedTile":
      ctx.strokeStyle = "rgba(40, 38, 36, 0.28)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(tileSize * 0.1, tileSize * 0.35);
      ctx.lineTo(tileSize * 0.55, tileSize * 0.5);
      ctx.lineTo(tileSize * 0.9, tileSize * 0.38);
      ctx.moveTo(tileSize * 0.35, tileSize * 0.15);
      ctx.lineTo(tileSize * 0.5, tileSize * 0.85);
      ctx.stroke();
      break;
    case "paleGrassPatch":
      ctx.fillStyle = "rgba(190, 210, 170, 0.2)";
      for (let i = 0; i < 3; i += 1) {
        ctx.fillRect(
          tileSize * (0.2 + rand(v + i) * 0.55),
          tileSize * (0.45 + rand(v + i + 3) * 0.35),
          2,
          5,
        );
      }
      break;
    case "emberGlow":
      ctx.fillStyle = `rgba(255, 100, 40, ${0.04 + rand(v) * 0.04})`;
      ctx.beginPath();
      ctx.arc(tileSize * (0.35 + rand(v + 1) * 0.3), tileSize * (0.4 + rand(v + 2) * 0.35), 4 + rand(v + 3) * 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "lavaFissure":
      ctx.strokeStyle = "rgba(255, 90, 40, 0.35)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tileSize * 0.12, tileSize * 0.55);
      ctx.lineTo(tileSize * 0.45, tileSize * 0.42);
      ctx.lineTo(tileSize * 0.78, tileSize * 0.62);
      ctx.stroke();
      break;
    default:
      break;
  }
}

export function drawFloorOverlay(ctx, type, variant, x, y, tileSize) {
  ctx.save();
  ctx.translate(x, y);
  drawFloorOverlayPatch(ctx, type, variant, tileSize);
  ctx.restore();
}

function drawTorchPost(ctx) {
  ctx.fillStyle = "rgba(10, 8, 6, 0.35)";
  ctx.beginPath();
  ctx.ellipse(0, 16, 10, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#3a322c";
  ctx.fillRect(-3, -18, 6, 34);
  ctx.fillStyle = "#6a5848";
  ctx.fillRect(-7, -22, 14, 6);
  ctx.fillStyle = "#ffb15a";
  ctx.fillRect(-3, -30, 6, 8);
  ctx.fillStyle = "#fff0c8";
  ctx.fillRect(-1, -32, 2, 4);
}

function drawRuinedArch(ctx) {
  ctx.fillStyle = "rgba(10, 8, 6, 0.3)";
  ctx.fillRect(-24, 10, 48, 6);
  ctx.fillStyle = "#6e675c";
  ctx.fillRect(-22, -18, 8, 32);
  ctx.fillRect(14, -14, 8, 28);
  ctx.fillStyle = "#8a8072";
  ctx.fillRect(-18, -24, 28, 7);
  ctx.fillStyle = "#4d6840";
  ctx.fillRect(-16, -22, 4, 3);
  ctx.fillRect(6, -21, 5, 2);
}

function drawCourtyardWagon(ctx) {
  ctx.fillStyle = "rgba(10, 8, 6, 0.3)";
  ctx.beginPath();
  ctx.ellipse(0, 14, 22, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#5c4030";
  ctx.fillRect(-18, -6, 36, 14);
  ctx.fillStyle = "#7a5840";
  ctx.fillRect(-16, -10, 32, 5);
  ctx.fillStyle = "#2a241e";
  ctx.beginPath();
  ctx.arc(-10, 10, 5, 0, Math.PI * 2);
  ctx.arc(12, 10, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawCanopyTree(ctx) {
  ctx.fillStyle = "rgba(10, 8, 6, 0.3)";
  ctx.beginPath();
  ctx.ellipse(0, 18, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#3a2a1c";
  ctx.fillRect(-4, -4, 8, 24);
  ctx.fillStyle = "#2f4a28";
  ctx.fillRect(-18, -28, 36, 16);
  ctx.fillRect(-14, -36, 26, 12);
  ctx.fillStyle = "#3f6234";
  ctx.fillRect(-12, -32, 10, 6);
}

function drawCourtyardRuinCluster(ctx, variant) {
  drawClusterAt(ctx, variant, [
    { type: "ruinedArch", x: -8, y: -6, scale: 1.15 },
    { type: "torchPost", x: 28, y: 4, scale: 1 },
    { type: "wallRubble", x: -30, y: 12, scale: 0.9 },
    { type: "weedTuft", x: 8, y: 16, scale: 0.8 },
  ]);
}

function drawCourtyardCampCluster(ctx, variant) {
  drawClusterAt(ctx, variant, [
    { type: "courtyardWagon", x: -16, y: 2, scale: 1 },
    { type: "barrelCrate", x: 22, y: 6, scale: 0.9 },
    { type: "torchPost", x: 36, y: -2, scale: 0.95 },
    { type: "banner", x: -36, y: -8, scale: 0.8 },
  ]);
}

const DECORATION_DRAWERS = {
  banner: drawBanner,
  brokenShield: drawBrokenShield,
  stoneColumn: drawStoneColumn,
  statue: drawStatue,
  crackedStone: drawCrackedStone,
  mushroom: drawMushroom,
  stump: drawStump,
  flowers: drawFlowers,
  bush: drawBush,
  roots: drawRoots,
  darkTree: drawDarkTree,
  blueMushroom: drawBlueMushroom,
  fireflies: drawFireflies,
  glowingPlant: drawGlowingPlant,
  oldLantern: drawOldLantern,
  coffin: drawCoffin,
  skullPile: drawSkullPile,
  candle: drawCandle,
  chain: drawChain,
  crackedGrave: drawCrackedGrave,
  grave: drawGrave,
  deadTree: drawDeadTree,
  bonePile: drawBonePile,
  moonStone: drawMoonStone,
  cursedFlower: drawCursedFlower,
  redCrystal: drawRedCrystal,
  brokenRune: drawBrokenRune,
  ashPile: drawAshPile,
  cursedCandle: drawCursedCandle,
  ruinWall: drawRuinWall,
  bookshelf: drawBookshelf,
  scrollPile: drawScrollPile,
  inkPot: drawInkPot,
  glowingBook: drawGlowingBook,
  deskDebris: drawDeskDebris,
  rock: drawRock,
  bone: drawBone,
  grassPatch: drawGrassPatch,
  ruin: drawRuin,
  iceCrystal: drawIceCrystal,
  lavaCrack: drawLavaCrack,
  barrelCrate: drawBarrelCrate,
  wallRubble: drawWallRubble,
  brokenPillar: drawBrokenPillar,
  fallenLeaves: drawFallenLeaves,
  scatteredPaper: drawScatteredPaper,
  scatteredBook: drawScatteredBook,
  graveDirt: drawGraveDirt,
  snowPatch: drawSnowPatch,
  iceCrack: drawIceCrack,
  frozenBone: drawFrozenBone,
  snowMound: drawSnowMound,
  tombstone: drawTombstone,
  fence: drawFence,
  brazier: drawBrazier,
  weedTuft: drawWeedTuft,
  moonlitRock: drawMoonlitRock,
  chapel: drawChapel,
  fallenLog: drawFallenLog,
  leafPile: drawLeafPile,
  deadBranch: drawDeadBranch,
  twistedRoots: drawTwistedRoots,
  glowingEyes: drawGlowingEyes,
  fogMist: drawFogMist,
  snowdrift: drawSnowdrift,
  frozenRock: drawFrozenRock,
  paleGrass: drawPaleGrass,
  reeds: drawReeds,
  lilyPad: drawLilyPad,
  mossClump: drawMossClump,
  ember: drawEmber,
  burntTree: drawBurntTree,
  pathStone: drawPathStone,
  brokenStatue: drawBrokenStatue,
  torchPost: drawTorchPost,
  ruinedArch: drawRuinedArch,
  courtyardWagon: drawCourtyardWagon,
  canopyTree: drawCanopyTree,
};

export function drawBiomeDecoration(ctx, type, variant) {
  const draw = DECORATION_DRAWERS[type];

  if (!draw) {
    drawCrackedStone(ctx, variant);
    return;
  }

  draw(ctx, variant);
}

export function isKnownDecoration(type) {
  return Boolean(DECORATION_DRAWERS[type]);
}
