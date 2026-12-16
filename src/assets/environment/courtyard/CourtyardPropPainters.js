/**
 * Original courtyard sprites, painted at the player's rendered scale.
 * One player height is 144px (GameConfig.player.renderHeight, padding included).
 * Dropping a PNG at the asset `src` replaces these canvases. See ASSET_GUIDE.md.
 */

const SLATE = ["#46525f", "#3c4753", "#556170", "#343d48", "#5d6b79"];
const SLATE_DARK = "#1c242e";
const SLATE_EDGE = "#7f8d9b";
const MOSS = "#2d4a36";
const MOSS_LIT = "#3e6246";
const WOOD = "#3c2c24";
const WOOD_LIT = "#6a4c38";
const WOOD_DARK = "#241812";
const RED = "#7c2432";
const RED_DARK = "#4c1420";
const GOLD = "#c4a15a";
const GOLD_DIM = "#7d6434";
const VINE = "#234030";

function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x | 0, y | 0, w | 0, h | 0);
}

function masonry(ctx, x, y, width, height, seed, brokenTop = 0) {
  let rowY = y;
  let row = 0;

  while (rowY < y + height) {
    const rowH = 12 + ((seed + row * 5) % 6);
    let colX = x + ((row % 2) * 10);
    let col = 0;

    while (colX < x + width) {
      const colW = 18 + ((seed + row * 13 + col * 7) % 16);
      const drawW = Math.min(colW, x + width - colX);
      const chip = brokenTop > 0 && rowY < y + brokenTop && ((seed + col + row) % 4 === 0);
      const color = SLATE[(seed + row + col) % SLATE.length];

      if (!chip && drawW > 4) {
        px(ctx, colX, rowY, drawW - 2, rowH - 2, color);
        px(ctx, colX, rowY, Math.max(4, drawW * 0.35), 2, SLATE_EDGE);
        px(ctx, colX, rowY + rowH - 3, drawW - 2, 2, SLATE_DARK);

        if ((seed + col * 3 + row) % 11 === 0) {
          px(ctx, colX + 4, rowY + 4, Math.max(4, drawW * 0.4), 2, SLATE_DARK);
        }
      }

      colX += colW;
      col += 1;
    }

    rowY += rowH;
    row += 1;
  }
}

function vines(ctx, x, y, length, seed) {
  for (let step = 0; step < length; step += 6) {
    const sway = ((seed + step) % 5) - 2;
    px(ctx, x + sway, y + step, 3, 7, (seed + step) % 2 === 0 ? VINE : MOSS_LIT);
    if (step % 12 === 0) {
      px(ctx, x + sway - 4, y + step + 2, 5, 3, MOSS);
    }
  }
}

function mossBase(ctx, x, y, width) {
  px(ctx, x, y, width, 8, MOSS);
  px(ctx, x + 6, y - 4, 10, 5, MOSS_LIT);
  px(ctx, x + width - 18, y - 3, 12, 4, MOSS);
}

function paintGrass(ctx) {
  const blades = [8, 16, 24, 34, 44];
  blades.forEach((x, index) => {
    const height = 18 + (index % 3) * 7;
    px(ctx, x, 40 - height, 3, height, index % 2 === 0 ? "#3d5a3a" : "#2a4630");
    px(ctx, x - 3, 40 - height + 6, 3, 3, "#4e6a44");
  });
}

function paintBush(ctx) {
  px(ctx, 18, 70, 70, 22, "#1a241c");
  px(ctx, 16, 28, 74, 48, "#234030");
  px(ctx, 28, 16, 52, 28, "#2d4a36");
  px(ctx, 36, 8, 28, 16, "#3e6246");
  px(ctx, 24, 40, 16, 10, "#1c3428");
  px(ctx, 58, 34, 14, 8, "#4e6a44");
  px(ctx, 40, 48, 5, 5, "#7c2432");
  px(ctx, 62, 52, 4, 4, "#c4a15a");
}

function paintBarrel(ctx) {
  px(ctx, 14, 96, 36, 10, "#14181c");
  for (let y = 18; y < 100; y += 6) {
    px(ctx, 12, y, 40, 5, y % 12 === 0 ? WOOD_LIT : WOOD);
    px(ctx, 12, y, 3, 5, WOOD_DARK);
  }
  px(ctx, 10, 28, 44, 5, "#2a3038");
  px(ctx, 10, 70, 44, 5, "#2a3038");
  px(ctx, 10, 28, 44, 2, SLATE_EDGE);
  px(ctx, 24, 36, 6, 28, "#5a4030");
  px(ctx, 18, 88, 14, 6, MOSS);
}

function paintCrate(ctx) {
  px(ctx, 10, 92, 70, 8, "#120e0c");
  px(ctx, 8, 22, 74, 72, WOOD);
  px(ctx, 8, 22, 74, 6, WOOD_LIT);
  px(ctx, 8, 86, 74, 8, WOOD_DARK);
  px(ctx, 14, 22, 8, 72, WOOD_DARK);
  px(ctx, 68, 22, 8, 72, "#4a3428");
  px(ctx, 30, 30, 28, 6, "#2a1c14");
  px(ctx, 36, 22, 8, 72, "#2a1c14");
  px(ctx, 16, 40, 4, 4, GOLD_DIM);
  px(ctx, 70, 78, 4, 4, GOLD_DIM);
  px(ctx, 20, 70, 18, 8, MOSS);
}

function paintTorch(ctx, frame) {
  px(ctx, 16, 176, 16, 8, "#10141a");
  px(ctx, 18, 36, 8, 146, "#2a3038");
  px(ctx, 16, 48, 12, 6, "#3e4652");
  px(ctx, 14, 40, 16, 8, WOOD_DARK);
  px(ctx, 12, 30, 20, 12, "#3a342c");
  const flame = [
    [8, 18],
    [6, 22],
    [10, 16],
    [7, 20],
  ][frame % 4];
  px(ctx, 14, 8 + (frame % 2), flame[0] + 8, flame[1], "#ff9a3c");
  px(ctx, 17, 4 + (frame % 3), 8, 14, "#ffd7a0");
  px(ctx, 19, 2, 4, 8, "#fff1d2");
  px(ctx, 22, 16, 3, 3, "#ffb15a");
}

function paintBanner(ctx) {
  px(ctx, 30, 390, 12, 8, "#10141a");
  px(ctx, 32, 16, 6, 376, "#2c241c");
  px(ctx, 28, 18, 14, 6, GOLD_DIM);
  px(ctx, 24, 10, 22, 8, GOLD);
  px(ctx, 8, 28, 48, 250, RED);
  px(ctx, 8, 28, 48, 8, GOLD);
  px(ctx, 8, 28, 5, 250, RED_DARK);
  px(ctx, 51, 28, 5, 230, GOLD_DIM);
  px(ctx, 18, 70, 28, 34, GOLD_DIM);
  px(ctx, 22, 78, 8, 16, "#e8d7b0");
  px(ctx, 34, 78, 8, 16, "#e8d7b0");
  px(ctx, 26, 70, 12, 8, "#e8d7b0");
  px(ctx, 14, 250, 14, 28, RED_DARK);
  px(ctx, 32, 262, 16, 22, RED);
  px(ctx, 18, 300, 10, 18, VINE);
}

function paintWagon(ctx) {
  px(ctx, 30, 230, 170, 16, "#10141a");
  px(ctx, 24, 150, 180, 64, WOOD);
  px(ctx, 24, 150, 180, 8, WOOD_LIT);
  px(ctx, 24, 200, 180, 14, WOOD_DARK);
  px(ctx, 36, 158, 16, 48, "#2a1c14");
  px(ctx, 70, 158, 16, 48, "#2a1c14");
  px(ctx, 150, 158, 16, 48, "#2a1c14");
  px(ctx, 48, 118, 70, 36, "#5a4030");
  px(ctx, 54, 124, 58, 8, WOOD_LIT);
  px(ctx, 130, 126, 52, 28, RED_DARK);
  px(ctx, 136, 132, 40, 6, GOLD_DIM);
  px(ctx, 40, 188, 28, 28, "#1a1e24");
  px(ctx, 46, 194, 16, 16, "#3a4048");
  px(ctx, 148, 190, 30, 30, "#1a1e24");
  px(ctx, 154, 196, 18, 18, "#3a4048");
  px(ctx, 170, 214, 22, 8, WOOD);
  px(ctx, 20, 214, 36, 10, MOSS);
  px(ctx, 80, 206, 24, 8, MOSS_LIT);
}

function paintStatue(ctx) {
  px(ctx, 36, 412, 70, 14, "#10141a");
  px(ctx, 28, 392, 86, 24, "#3a4450");
  px(ctx, 34, 384, 74, 12, SLATE_EDGE);
  masonry(ctx, 48, 250, 46, 140, 4);
  px(ctx, 40, 250, 62, 18, "#5d6b79");
  px(ctx, 30, 230, 22, 70, "#343d48");
  px(ctx, 90, 236, 16, 90, "#2c343e");
  px(ctx, 96, 220, 6, 40, GOLD_DIM);
  px(ctx, 46, 168, 50, 78, "#46525f");
  px(ctx, 54, 188, 34, 42, RED_DARK);
  px(ctx, 34, 108, 74, 68, "#556170");
  px(ctx, 28, 78, 22, 48, "#5d6b79");
  px(ctx, 92, 78, 22, 48, "#5d6b79");
  px(ctx, 30, 62, 18, 28, "#6a7886");
  px(ctx, 94, 62, 18, 28, "#6a7886");
  px(ctx, 46, 96, 50, 28, "#6a7886");
  px(ctx, 58, 118, 26, 10, "#d8c8a8");
  px(ctx, 64, 128, 14, 8, "#2a3138");
  px(ctx, 52, 108, 8, 6, SLATE_DARK);
  px(ctx, 82, 108, 8, 6, SLATE_DARK);
  px(ctx, 48, 146, 46, 8, GOLD);
  px(ctx, 18, 300, 14, 70, "#3c4753");
  px(ctx, 108, 250, 10, 50, VINE);
  mossBase(ctx, 32, 400, 78);
  px(ctx, 70, 300, 8, 20, SLATE_DARK);
}

function paintTree(ctx, frame) {
  px(ctx, 120, 600, 60, 16, "#10141a");
  px(ctx, 138, 430, 24, 180, "#3a2a22");
  px(ctx, 132, 470, 10, 80, "#2a1c14");
  px(ctx, 110, 560, 28, 12, "#2a1c14");
  px(ctx, 160, 568, 30, 10, "#2a1c14");
  const puff = frame % 2;
  px(ctx, 40, 250 + puff, 220, 160, "#1e3428");
  px(ctx, 20, 300, 80, 90, "#234030");
  px(ctx, 190, 280, 90, 110, "#234030");
  px(ctx, 70, 140, 160, 130, "#2d4a36");
  px(ctx, 100, 70, 100, 90, "#3e6246");
  px(ctx, 80, 180, 40, 24, "#4e6a44");
  px(ctx, 160, 120, 36, 20, "#1a2c22");
  px(ctx, 120, 200, 8, 40, VINE);
  px(ctx, 150, 240, 6, 30, MOSS_LIT);
  vines(ctx, 146, 360, 70, 3);
}

function paintWall(ctx) {
  px(ctx, 16, 530, 200, 18, "#10141a");
  masonry(ctx, 20, 80, 190, 450, 9, 70);
  px(ctx, 20, 70, 36, 28, "#556170");
  px(ctx, 70, 86, 30, 22, "#46525f");
  px(ctx, 150, 64, 40, 34, "#3c4753");
  px(ctx, 96, 180, 16, 48, "#12161c");
  px(ctx, 48, 300, 40, 28, "#12161c");
  vines(ctx, 40, 90, 120, 2);
  vines(ctx, 160, 120, 160, 6);
  mossBase(ctx, 24, 512, 180);
  px(ctx, 30, 40, 18, 10, MOSS_LIT);
}

function paintGate(ctx, frame) {
  px(ctx, 40, 670, 180, 22, "#10141a");
  px(ctx, 340, 670, 180, 22, "#10141a");
  masonry(ctx, 36, 120, 150, 550, 3, 80);
  masonry(ctx, 360, 140, 150, 530, 8, 60);
  px(ctx, 150, 250, 40, 36, "#5d6b79");
  px(ctx, 190, 220, 50, 30, "#46525f");
  px(ctx, 250, 200, 46, 34, "#556170");
  px(ctx, 300, 230, 40, 28, "#3c4753");
  px(ctx, 186, 360, 168, 310, "#10141a");
  px(ctx, 206, 390, 128, 250, "#1a1420");
  px(ctx, 168, 348, 36, 28, "#5d6b79");
  px(ctx, 196, 316, 34, 28, "#556170");
  px(ctx, 224, 292, 36, 26, "#6a7886");
  px(ctx, 254, 278, 36, 24, "#8b98a6");
  px(ctx, 286, 292, 36, 26, "#6a7886");
  px(ctx, 316, 316, 34, 28, "#556170");
  px(ctx, 342, 348, 36, 28, "#5d6b79");
  px(ctx, 248, 284, 12, 16, GOLD_DIM);
  px(ctx, 210, 250, 20, 50, "#7f8d9b");
  px(ctx, 300, 260, 18, 40, "#7f8d9b");
  const flicker = frame % 2;
  px(ctx, 150, 430 + flicker, 16, 22, "#ff9a3c");
  px(ctx, 154, 424 + flicker, 8, 12, "#ffd7a0");
  px(ctx, 368, 450 - flicker, 16, 22, "#ff9a3c");
  px(ctx, 372, 444, 8, 12, "#ffd7a0");
  vines(ctx, 60, 160, 180, 1);
  vines(ctx, 470, 180, 200, 4);
  mossBase(ctx, 40, 650, 140);
  mossBase(ctx, 370, 650, 130);
  px(ctx, 210, 640, 40, 16, "#3a4450");
  px(ctx, 300, 648, 28, 12, "#343d48");
  px(ctx, 230, 180, 70, 8, GOLD_DIM);
}

function paintFountain(ctx, frame) {
  px(ctx, 28, 176, 180, 18, "#10141a");
  px(ctx, 20, 120, 196, 58, "#3c4753");
  px(ctx, 28, 112, 180, 16, "#5d6b79");
  px(ctx, 36, 128, 164, 36, "#243038");
  const ripple = frame % 4;
  px(ctx, 60 + ripple, 138, 110, 8, "#3d5c6a");
  px(ctx, 78, 146, 70, 5, "#6a8c98");
  px(ctx, 96, 70, 44, 62, "#46525f");
  px(ctx, 104, 48, 28, 28, "#556170");
  px(ctx, 100, 36, 10, 16, "#6a7886");
  px(ctx, 122, 36, 10, 16, "#6a7886");
  px(ctx, 108, 52, 16, 6, "#d8c8a8");
  px(ctx, 40, 112, 156, 5, GOLD_DIM);
  px(ctx, 48, 108, 20, 8, GOLD);
  mossBase(ctx, 30, 168, 50);
  px(ctx, 150, 166, 36, 8, MOSS);
  px(ctx, 112, 64, 8, 10, "#8ec8d4");
}

function paintPillar(ctx) {
  px(ctx, 16, 300, 70, 14, "#10141a");
  px(ctx, 22, 250, 58, 54, "#3c4753");
  masonry(ctx, 30, 70, 42, 190, 6);
  px(ctx, 26, 56, 50, 18, "#5d6b79");
  px(ctx, 48, 24, 22, 36, "#46525f");
  px(ctx, 70, 40, 16, 14, "#343d48");
  px(ctx, 18, 90, 14, 10, "#556170");
  vines(ctx, 34, 80, 90, 5);
  mossBase(ctx, 24, 290, 54);
}

function paintFallenPillar(ctx) {
  px(ctx, 10, 58, 180, 14, "#10141a");
  px(ctx, 8, 28, 176, 32, "#46525f");
  px(ctx, 8, 28, 176, 6, "#6a7886");
  px(ctx, 8, 52, 176, 8, "#2c343e");
  for (let x = 20; x < 170; x += 28) {
    px(ctx, x, 34, 3, 20, SLATE_DARK);
  }
  px(ctx, 150, 20, 28, 18, "#3c4753");
  mossBase(ctx, 16, 52, 40);
  vines(ctx, 80, 26, 20, 2);
}

function paintStairs(ctx) {
  px(ctx, 16, 210, 250, 16, "#10141a");
  const steps = [168, 140, 112, 84, 56];
  steps.forEach((top, index) => {
    const inset = index * 14;
    px(ctx, 24 + inset, top, 230 - inset * 2, 30, SLATE[index % SLATE.length]);
    px(ctx, 24 + inset, top, 230 - inset * 2, 4, SLATE_EDGE);
    px(ctx, 24 + inset, top + 24, 230 - inset * 2, 5, SLATE_DARK);
  });
  px(ctx, 20, 70, 22, 140, "#343d48");
  px(ctx, 236, 90, 18, 100, "#2c343e");
  vines(ctx, 40, 60, 80, 3);
  mossBase(ctx, 30, 190, 70);
  px(ctx, 150, 150, 30, 10, MOSS);
}

function paintBarricade(ctx) {
  px(ctx, 16, 100, 150, 12, "#10141a");
  px(ctx, 20, 70, 140, 16, WOOD);
  px(ctx, 24, 48, 130, 14, WOOD_LIT);
  px(ctx, 40, 30, 10, 70, WOOD_DARK);
  px(ctx, 110, 24, 10, 76, "#4a3428");
  px(ctx, 70, 36, 12, 60, WOOD);
  px(ctx, 18, 78, 40, 8, "#5a4030");
  px(ctx, 120, 40, 28, 8, WOOD_DARK);
  px(ctx, 30, 88, 24, 8, MOSS);
  px(ctx, 88, 20, 4, 16, "#c8c2b8");
}

export function registerCourtyardProps(define) {
  const props = [
    {
      id: "courtyard-grass",
      src: "./src/assets/environment/courtyard/vegetation/courtyard-grass.png",
      width: 56,
      height: 42,
      anchorX: 28,
      anchorY: 40,
      sway: 0.08,
      shadow: { rx: 16, ry: 5, ox: 3, oy: 2 },
      paint: paintGrass,
    },
    {
      id: "hedge-bush",
      src: "./src/assets/environment/courtyard/vegetation/hedge-bush.png",
      width: 108,
      height: 100,
      anchorX: 54,
      anchorY: 92,
      sway: 0.03,
      shadow: { rx: 36, ry: 10, ox: 6, oy: 3 },
      paint: paintBush,
    },
    {
      id: "supply-barrel",
      src: "./src/assets/environment/courtyard/props/supply-barrel.png",
      width: 64,
      height: 112,
      anchorX: 32,
      anchorY: 106,
      shadow: { rx: 22, ry: 8, ox: 4, oy: 2 },
      paint: paintBarrel,
    },
    {
      id: "supply-crate",
      src: "./src/assets/environment/courtyard/props/supply-crate.png",
      width: 90,
      height: 104,
      anchorX: 45,
      anchorY: 100,
      shadow: { rx: 32, ry: 9, ox: 5, oy: 2 },
      paint: paintCrate,
    },
    {
      id: "torch-post",
      src: "./src/assets/environment/courtyard/lighting/torch-post.png",
      width: 44,
      height: 190,
      anchorX: 22,
      anchorY: 182,
      frameCount: 4,
      frameWidth: 44,
      frameHeight: 190,
      fps: 8,
      sheetColumns: 4,
      shadow: { rx: 14, ry: 6, ox: 3, oy: 2 },
      lights: [{ x: 0, y: -162, radius: 110, groundX: 0, groundY: 0, groundRadius: 250 }],
      paint: paintTorch,
    },
    {
      id: "clan-banner",
      src: "./src/assets/environment/courtyard/props/clan-banner.png",
      width: 64,
      height: 404,
      anchorX: 35,
      anchorY: 396,
      sway: 0.025,
      occludes: true,
      shadow: { rx: 16, ry: 6, ox: 4, oy: 2 },
      paint: paintBanner,
    },
    {
      id: "supply-wagon",
      src: "./src/assets/environment/courtyard/props/supply-wagon.png",
      width: 220,
      height: 252,
      anchorX: 110,
      anchorY: 242,
      occludes: true,
      shadow: { rx: 90, ry: 18, ox: 12, oy: 4 },
      paint: paintWagon,
    },
    {
      id: "warrior-statue",
      src: "./src/assets/environment/courtyard/architecture/warrior-statue.png",
      width: 140,
      height: 432,
      anchorX: 70,
      anchorY: 422,
      occludes: true,
      shadow: { rx: 40, ry: 12, ox: 8, oy: 3 },
      paint: paintStatue,
    },
    {
      id: "courtyard-tree",
      src: "./src/assets/environment/courtyard/vegetation/courtyard-tree.png",
      width: 300,
      height: 624,
      anchorX: 150,
      anchorY: 608,
      frameCount: 2,
      frameWidth: 300,
      frameHeight: 624,
      fps: 2,
      sheetColumns: 2,
      sway: 0.012,
      occludes: true,
      shadow: { rx: 70, ry: 16, ox: 10, oy: 4 },
      paint: paintTree,
    },
    {
      id: "broken-wall",
      src: "./src/assets/environment/courtyard/architecture/broken-wall.png",
      width: 230,
      height: 560,
      anchorX: 115,
      anchorY: 544,
      occludes: true,
      shadow: { rx: 90, ry: 16, ox: 10, oy: 4 },
      paint: paintWall,
    },
    {
      id: "ruined-gate",
      src: "./src/assets/environment/courtyard/architecture/ruined-gate.png",
      width: 540,
      height: 704,
      anchorX: 270,
      anchorY: 688,
      frameCount: 2,
      frameWidth: 540,
      frameHeight: 704,
      fps: 6,
      sheetColumns: 2,
      occludes: true,
      shadow: { rx: 200, ry: 22, ox: 16, oy: 4 },
      lights: [
        { x: -112, y: -250, radius: 130, groundX: -112, groundY: 8, groundRadius: 280 },
        { x: 112, y: -230, radius: 130, groundX: 112, groundY: 8, groundRadius: 280 },
      ],
      paint: paintGate,
    },
    {
      id: "stone-fountain",
      src: "./src/assets/environment/courtyard/architecture/stone-fountain.png",
      width: 236,
      height: 200,
      anchorX: 118,
      anchorY: 190,
      frameCount: 4,
      frameWidth: 236,
      frameHeight: 200,
      fps: 5,
      sheetColumns: 4,
      occludes: true,
      shadow: { rx: 92, ry: 18, ox: 8, oy: 3 },
      paint: paintFountain,
    },
    {
      id: "broken-pillar",
      src: "./src/assets/environment/courtyard/architecture/broken-pillar.png",
      width: 100,
      height: 320,
      anchorX: 50,
      anchorY: 310,
      occludes: true,
      shadow: { rx: 32, ry: 10, ox: 6, oy: 2 },
      paint: paintPillar,
    },
    {
      id: "fallen-pillar",
      src: "./src/assets/environment/courtyard/architecture/fallen-pillar.png",
      width: 200,
      height: 76,
      anchorX: 100,
      anchorY: 68,
      shadow: { rx: 80, ry: 12, ox: 6, oy: 2 },
      paint: paintFallenPillar,
    },
    {
      id: "overgrown-stairs",
      src: "./src/assets/environment/courtyard/architecture/overgrown-stairs.png",
      width: 280,
      height: 230,
      anchorX: 140,
      anchorY: 220,
      occludes: true,
      shadow: { rx: 110, ry: 16, ox: 8, oy: 3 },
      paint: paintStairs,
    },
    {
      id: "wooden-barricade",
      src: "./src/assets/environment/courtyard/props/wooden-barricade.png",
      width: 180,
      height: 116,
      anchorX: 90,
      anchorY: 108,
      shadow: { rx: 70, ry: 12, ox: 6, oy: 2 },
      paint: paintBarricade,
    },
  ];

  for (const prop of props) {
    define(prop);
  }
}
