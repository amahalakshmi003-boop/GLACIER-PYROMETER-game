const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

let width = 0;
let height = 0;
let snowflakes = [];
let stars = [];
let fogBands = [];
let iceSparkles = [];
let time = 0;

// Game settings (connected to Settings menu)
const settings = {
  showSnow: true,
  showAurora: true,
  soundEnabled: true,
  snowDensity: 140,
};

// Level data
const levels = {
  1: { name: "Frozen Awakening", temp: "0.85 kT", target: ["red", "blue", "yellow", "green"] },
  2: {
    name: "Dual Ice Bridges",
    temp: "0.85 kT",
    target: ["blue", "yellow", "green", "red"],
    target2: ["green", "red", "yellow", "blue"],
    tempTarget1: 1.35,
    tempTarget2: 1.65,
  },
  3: {
    name: "Shattered Temperature",
    temp: "0.85 kT",
    target: ["green", "red", "blue", "yellow"],
    target2: ["yellow", "green", "red", "blue"],
    target3: ["red", "yellow", "blue", "green"],
  },
  4: {
    name: "Blizzard Pressure",
    temp: "0.85 kT",
    target: ["yellow", "red", "green", "blue"],
    target2: ["blue", "green", "yellow", "red"],
    target3: ["red", "blue", "green", "yellow"],
  },
  5: {
    name: "Glacier Pyrometer",
    temp: "0.85 kT",
    target: ["red", "green", "blue", "yellow"],
    target2: ["blue", "red", "yellow", "green"],
    target3: ["yellow", "blue", "green", "red"],
    target4: ["green", "yellow", "red", "blue"],
  },
};

let currentLevel = 1;
let unlockedLevel = 1;
let completedLevels = [];
let levelCompleted = false;
let isPaused = false;
let level2Timer = 90;
let level3Timer = 75;
let level4Timer = 65;
let level5Timer = 55;
let score = 0;

function loadProgress() {
  try {
    const saved = localStorage.getItem("glacierPyrometerProgress");
    if (saved) {
      const data = JSON.parse(saved);
      if (typeof data.unlockedLevel === "number") unlockedLevel = Math.max(1, data.unlockedLevel);
      if (Array.isArray(data.completedLevels)) completedLevels = data.completedLevels;
      if (typeof data.score === "number") score = data.score;
    }
  } catch (e) {
    // Ignore storage errors
  }
}

function saveProgress() {
  try {
    localStorage.setItem(
      "glacierPyrometerProgress",
      JSON.stringify({ unlockedLevel, completedLevels, score })
    );
  } catch (e) {
    // Ignore storage errors
  }
}

function updateLevelCardsUI() {
  document.querySelectorAll(".level-card").forEach((card) => {
    const lvl = Number(card.getAttribute("data-level"));
    const meta = card.querySelector(".level-meta");
    if (!meta) return;
    if (completedLevels.includes(lvl)) {
      meta.textContent = "Completed ✓ · Replay";
    } else if (lvl <= unlockedLevel) {
      meta.textContent = "Unlocked · Play";
    } else {
      meta.textContent = "Locked 🔒";
    }
  });
}

// Player explorer state
const player = {
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  width: 34,
  height: 62,
  maxSpeed: 230,
  accel: 1400,
  friction: 1100,
  jumpForce: -460,
  gravity: 1150,
  onGround: true,
  facing: 1, // 1 = right, -1 = left
  isMoving: false,
  walkTime: 0,
  initialized: false,
  health: 100,
  maxHealth: 100,
  damageFlash: 0,
  invulnTimer: 0,
};

const keys = {
  left: false,
  right: false,
  jump: false,
};

// Interactive Pyrometer Machine state
const pyrometerMachine = {
  activated: false,
  puzzleSolved: false,
  activationTime: 0,
  messageTimer: 0,
  message: "",
  selectedFilament: null, // "red" | "blue" | "yellow" | "green" | null
  slots: [
    { name: "red", color: "#ff4d5a", glow: "rgba(255, 77, 90, 0.85)", insertedColor: null },
    { name: "blue", color: "#42c6ff", glow: "rgba(66, 198, 255, 0.85)", insertedColor: null },
    { name: "yellow", color: "#ffd447", glow: "rgba(255, 212, 71, 0.85)", insertedColor: null },
    { name: "green", color: "#47f08e", glow: "rgba(71, 240, 142, 0.85)", insertedColor: null },
  ],
};

// Second Pyrometer Machine for Level 2 (Dual Ice Bridges)
const pyrometerMachine2 = {
  activated: false,
  puzzleSolved: false,
  slots: [
    { name: "red", color: "#ff4d5a", insertedColor: null },
    { name: "blue", color: "#42c6ff", insertedColor: null },
    { name: "yellow", color: "#ffd447", insertedColor: null },
    { name: "green", color: "#47f08e", insertedColor: null },
  ],
};

// Third Pyrometer Machine for Level 3 (Shattered Temperature)
const pyrometerMachine3 = {
  activated: false,
  puzzleSolved: false,
  slots: [
    { name: "red", color: "#ff4d5a", insertedColor: null },
    { name: "blue", color: "#42c6ff", insertedColor: null },
    { name: "yellow", color: "#ffd447", insertedColor: null },
    { name: "green", color: "#47f08e", insertedColor: null },
  ],
};

// Fourth Pyrometer Machine for Level 5 (Glacier Pyrometer)
const pyrometerMachine4 = {
  activated: false,
  puzzleSolved: false,
  slots: [
    { name: "red", color: "#ff4d5a", insertedColor: null },
    { name: "blue", color: "#42c6ff", insertedColor: null },
    { name: "yellow", color: "#ffd447", insertedColor: null },
    { name: "green", color: "#47f08e", insertedColor: null },
  ],
};

const filamentColors = {
  red: "#ff4d5a",
  blue: "#42c6ff",
  yellow: "#ffd447",
  green: "#47f08e",
};

// Temperature Controls System (in kilo-temperature, kT)
const tempSystem = {
  current: 0.85,
  min: 0.20,
  max: 2.20,
  safeMin: 1.20,
  safeMax: 1.50,
  step: 0.05,
  targetReachedNotified: false,
};

// Fragile Ice-Core Melting System
const iceCore = {
  health: 100,
  maxHealth: 100,
  isGameOver: false,
  droplets: [],
};

function getLeftPlatform() {
  return { x: width * 0.28, y: height * 0.71, w: width * 0.13, h: 16 };
}

function getRightPlatform() {
  return { x: width * 0.59, y: height * 0.69, w: width * 0.14, h: 16 };
}

function positionPlayerOnPlatform() {
  const plat = getLeftPlatform();
  if (!player.initialized) {
    player.x = plat.x + plat.w * 0.5;
    player.initialized = true;
  } else {
    player.x = Math.max(player.width, Math.min(width - player.width, player.x));
  }
  player.y = plat.y;
}

function resizeCanvas() {
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = width;
  canvas.height = height;
  createAtmosphere();
  positionPlayerOnPlatform();
}

function createAtmosphere() {
  const starCount = Math.floor((width * height) / 14000);
  stars = [];
  for (let i = 0; i < starCount; i++) {
    stars.push({
      x: Math.random() * width,
      y: Math.random() * (height * 0.48),
      radius: Math.random() * 1.4 + 0.4,
      twinkleSpeed: Math.random() * 1.5 + 0.6,
      phase: Math.random() * Math.PI * 2,
    });
  }

  createSnowflakes();

  // Drifting fog bands across valleys and ice surface
  fogBands = [];
  for (let i = 0; i < 6; i++) {
    fogBands.push({
      x: Math.random() * width,
      y: height * (0.5 + i * 0.07),
      radiusX: width * (0.18 + Math.random() * 0.16),
      radiusY: height * (0.045 + Math.random() * 0.03),
      speed: (0.18 + Math.random() * 0.22) * (i % 2 === 0 ? 1 : -1),
      alpha: 0.09 + Math.random() * 0.07,
    });
  }

  // Blue and white ice glint sparkles
  iceSparkles = [];
  for (let i = 0; i < 32; i++) {
    iceSparkles.push({
      x: Math.random() * width,
      y: height * (0.45 + Math.random() * 0.45),
      size: 2 + Math.random() * 3.5,
      phase: Math.random() * Math.PI * 2,
      speed: 1.2 + Math.random() * 1.8,
    });
  }
}

function createSnowflakes() {
  const flakeCount = settings.snowDensity;
  snowflakes = [];
  for (let i = 0; i < flakeCount; i++) {
    snowflakes.push({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: Math.random() * 2.5 + 0.8,
      speedY: Math.random() * 0.9 + 0.35,
      speedX: Math.random() * 0.5 - 0.25,
      alpha: Math.random() * 0.55 + 0.35,
    });
  }
}

function drawSky() {
  const sky = ctx.createLinearGradient(0, 0, 0, height * 0.72);
  sky.addColorStop(0, "#051428");
  sky.addColorStop(0.35, "#0d2e52");
  sky.addColorStop(0.68, "#1c5d87");
  sky.addColorStop(1, "#7fd1e8");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);
}

function drawStars() {
  for (const star of stars) {
    const twinkle = 0.45 + 0.55 * Math.sin(time * star.twinkleSpeed + star.phase);
    ctx.fillStyle = `rgba(225, 246, 255, ${twinkle.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawAurora() {
  if (!settings.showAurora) return;

  ctx.save();
  ctx.globalCompositeOperation = "screen";

  const aurora1 = ctx.createLinearGradient(0, height * 0.05, width, height * 0.38);
  aurora1.addColorStop(0, "rgba(40, 220, 195, 0)");
  aurora1.addColorStop(0.3, "rgba(62, 235, 200, 0.16)");
  aurora1.addColorStop(0.6, "rgba(102, 212, 255, 0.18)");
  aurora1.addColorStop(1, "rgba(62, 235, 200, 0)");

  ctx.fillStyle = aurora1;
  ctx.beginPath();
  ctx.moveTo(0, height * 0.25);
  for (let x = 0; x <= width; x += 40) {
    const wave =
      Math.sin(x * 0.004 + time * 0.35) * 28 +
      Math.cos(x * 0.009 - time * 0.2) * 14;
    ctx.lineTo(x, height * 0.18 + wave);
  }
  ctx.lineTo(width, height * 0.45);
  ctx.lineTo(0, height * 0.45);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawMountainLayer(points, fillStyle, highlightColor) {
  ctx.fillStyle = fillStyle;
  ctx.beginPath();
  ctx.moveTo(0, height);
  for (const pt of points) {
    ctx.lineTo(pt.x * width, pt.y * height);
  }
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  // Draw crisp sunlit ice facet highlights on the left ridges
  if (highlightColor) {
    ctx.fillStyle = highlightColor;
    for (let i = 1; i < points.length - 1; i += 2) {
      const peak = points[i];
      const left = points[i - 1];
      const right = points[i + 1];
      ctx.beginPath();
      ctx.moveTo(peak.x * width, peak.y * height);
      ctx.lineTo(left.x * width, left.y * height);
      ctx.lineTo(((left.x + right.x) / 2) * width, (peak.y + 0.22) * height);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawGlaciers() {
  // Distant misty glacier range
  const farRange = [
    { x: 0.0, y: 0.62 },
    { x: 0.12, y: 0.44 },
    { x: 0.24, y: 0.56 },
    { x: 0.38, y: 0.38 },
    { x: 0.52, y: 0.55 },
    { x: 0.68, y: 0.36 },
    { x: 0.82, y: 0.53 },
    { x: 0.94, y: 0.42 },
    { x: 1.0, y: 0.58 },
  ];
  const farGrad = ctx.createLinearGradient(0, height * 0.36, 0, height * 0.72);
  farGrad.addColorStop(0, "#cdeefd");
  farGrad.addColorStop(1, "#4c8eb2");
  drawMountainLayer(farRange, farGrad, "rgba(255, 255, 255, 0.22)");

  // Midground sharp ice peaks
  const midRange = [
    { x: 0.0, y: 0.72 },
    { x: 0.16, y: 0.52 },
    { x: 0.3, y: 0.66 },
    { x: 0.48, y: 0.49 },
    { x: 0.64, y: 0.68 },
    { x: 0.79, y: 0.47 },
    { x: 1.0, y: 0.69 },
  ];
  const midGrad = ctx.createLinearGradient(0, height * 0.47, 0, height * 0.78);
  midGrad.addColorStop(0, "#a8e3f9");
  midGrad.addColorStop(0.55, "#3a7ca5");
  midGrad.addColorStop(1, "#18466b");
  drawMountainLayer(midRange, midGrad, "rgba(218, 246, 255, 0.25)");
}

function drawFrozenLake() {
  const lakeTop = height * 0.7;
  const lakeGrad = ctx.createLinearGradient(0, lakeTop, 0, height);
  lakeGrad.addColorStop(0, "#6dc4e2");
  lakeGrad.addColorStop(0.35, "#2b7fa6");
  lakeGrad.addColorStop(1, "#0f3857");
  ctx.fillStyle = lakeGrad;
  ctx.fillRect(0, lakeTop, width, height - lakeTop);

  // Subtle horizontal ice shimmer bands
  ctx.strokeStyle = "rgba(220, 247, 255, 0.22)";
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 6; i++) {
    const y = lakeTop + 18 + i * ((height - lakeTop) / 7);
    const offset = Math.sin(time * 0.6 + i) * 18;
    ctx.beginPath();
    ctx.moveTo(width * 0.1 + offset, y);
    ctx.lineTo(width * 0.9 - offset, y);
    ctx.stroke();
  }
}

function drawSnowBanks() {
  ctx.fillStyle = "#dcf3fc";
  ctx.beginPath();
  ctx.moveTo(0, height * 0.84);
  ctx.quadraticCurveTo(width * 0.22, height * 0.78, width * 0.46, height * 0.88);
  ctx.quadraticCurveTo(width * 0.72, height * 0.96, width, height * 0.82);
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();

  const bankShade = ctx.createLinearGradient(0, height * 0.82, 0, height);
  bankShade.addColorStop(0, "rgba(182, 228, 246, 0.1)");
  bankShade.addColorStop(1, "rgba(38, 108, 148, 0.45)");
  ctx.fillStyle = bankShade;
  ctx.fill();
}

function drawIceCaves() {
  const caves = [
    { x: width * 0.14, y: height * 0.77, w: width * 0.13, h: height * 0.12 },
    { x: width * 0.84, y: height * 0.75, w: width * 0.14, h: height * 0.13 },
  ];

  for (const cave of caves) {
    ctx.save();

    // Outer frosty ice cliff arch
    const cliffGrad = ctx.createLinearGradient(
      cave.x,
      cave.y - cave.h,
      cave.x,
      cave.y + cave.h * 0.2
    );
    cliffGrad.addColorStop(0, "#b8ecff");
    cliffGrad.addColorStop(0.5, "#3a89b5");
    cliffGrad.addColorStop(1, "#123f63");

    ctx.fillStyle = cliffGrad;
    ctx.beginPath();
    ctx.moveTo(cave.x - cave.w * 0.78, cave.y + 8);
    ctx.lineTo(cave.x - cave.w * 0.56, cave.y - cave.h * 0.92);
    ctx.lineTo(cave.x - cave.w * 0.12, cave.y - cave.h * 1.15);
    ctx.lineTo(cave.x + cave.w * 0.42, cave.y - cave.h * 0.98);
    ctx.lineTo(cave.x + cave.w * 0.82, cave.y + 8);
    ctx.closePath();
    ctx.fill();

    // Snow cap along the cave roof
    ctx.fillStyle = "rgba(235, 250, 255, 0.85)";
    ctx.beginPath();
    ctx.moveTo(cave.x - cave.w * 0.56, cave.y - cave.h * 0.92);
    ctx.lineTo(cave.x - cave.w * 0.12, cave.y - cave.h * 1.15);
    ctx.lineTo(cave.x + cave.w * 0.42, cave.y - cave.h * 0.98);
    ctx.lineTo(cave.x + cave.w * 0.2, cave.y - cave.h * 0.82);
    ctx.lineTo(cave.x - cave.w * 0.15, cave.y - cave.h * 0.92);
    ctx.closePath();
    ctx.fill();

    // Deep glowing ice cave opening
    const innerGrad = ctx.createRadialGradient(
      cave.x,
      cave.y - cave.h * 0.28,
      cave.w * 0.04,
      cave.x,
      cave.y - cave.h * 0.28,
      cave.w * 0.55
    );
    innerGrad.addColorStop(0, "rgba(125, 232, 255, 0.65)");
    innerGrad.addColorStop(0.5, "rgba(18, 86, 134, 0.85)");
    innerGrad.addColorStop(1, "rgba(5, 26, 48, 0.95)");

    ctx.fillStyle = innerGrad;
    ctx.beginPath();
    ctx.moveTo(cave.x - cave.w * 0.42, cave.y + 4);
    ctx.quadraticCurveTo(
      cave.x,
      cave.y - cave.h * 1.05,
      cave.x + cave.w * 0.42,
      cave.y + 4
    );
    ctx.closePath();
    ctx.fill();

    // Hanging icicles along the cave entrance
    ctx.fillStyle = "rgba(214, 246, 255, 0.85)";
    const icicleCount = 6;
    for (let i = 0; i < icicleCount; i++) {
      const t = (i + 0.5) / icicleCount;
      const ix = cave.x - cave.w * 0.34 + t * cave.w * 0.68;
      const archY =
        cave.y - cave.h * (0.42 + Math.sin(t * Math.PI) * 0.26);
      const len = 10 + (i % 3) * 7;
      ctx.beginPath();
      ctx.moveTo(ix - 3.5, archY);
      ctx.lineTo(ix + 3.5, archY);
      ctx.lineTo(ix, archY + len);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }
}

function drawFrozenPlatformsAndBridge() {
  const leftPlat = getLeftPlatform();
  const rightPlat = getRightPlatform();

  // Draw crystal ice arch bridge connecting the two frozen platforms
  ctx.save();
  const bridgeStartX = leftPlat.x + leftPlat.w - 4;
  const bridgeStartY = leftPlat.y + 6;
  const bridgeEndX = rightPlat.x + 4;
  const bridgeEndY = rightPlat.y + 6;
  const midX = (bridgeStartX + bridgeEndX) / 2;
  const archY = Math.min(bridgeStartY, bridgeEndY) - 24;

  // Bridge underside glow
  ctx.strokeStyle = "rgba(110, 224, 255, 0.45)";
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(bridgeStartX, bridgeStartY + 3);
  ctx.quadraticCurveTo(midX, archY + 6, bridgeEndX, bridgeEndY + 3);
  ctx.stroke();

  // Bridge ice deck
  const bridgeGrad = ctx.createLinearGradient(bridgeStartX, archY, bridgeEndX, bridgeEndY);
  bridgeGrad.addColorStop(0, "#d4f4ff");
  bridgeGrad.addColorStop(0.5, "#7ad6f5");
  bridgeGrad.addColorStop(1, "#c8f0ff");
  ctx.strokeStyle = bridgeGrad;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(bridgeStartX, bridgeStartY);
  ctx.quadraticCurveTo(midX, archY, bridgeEndX, bridgeEndY);
  ctx.stroke();

  // Subtle crystalline railing segments
  ctx.strokeStyle = "rgba(224, 248, 255, 0.6)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(bridgeStartX, bridgeStartY - 12);
  ctx.quadraticCurveTo(midX, archY - 12, bridgeEndX, bridgeEndY - 12);
  ctx.stroke();

  // Helper to draw a single frozen platform
  const platforms = [leftPlat, rightPlat];
  for (const plat of platforms) {
    // Support ice pillars beneath platform
    ctx.fillStyle = "rgba(42, 118, 160, 0.72)";
    ctx.beginPath();
    ctx.moveTo(plat.x + 12, plat.y + plat.h);
    ctx.lineTo(plat.x + plat.w - 12, plat.y + plat.h);
    ctx.lineTo(plat.x + plat.w * 0.68, plat.y + plat.h + 44);
    ctx.lineTo(plat.x + plat.w * 0.32, plat.y + plat.h + 44);
    ctx.closePath();
    ctx.fill();

    // Main ice slab
    const slabGrad = ctx.createLinearGradient(plat.x, plat.y, plat.x, plat.y + plat.h);
    slabGrad.addColorStop(0, "#e6f8ff");
    slabGrad.addColorStop(0.5, "#7fd0f0");
    slabGrad.addColorStop(1, "#2a7da8");
    ctx.fillStyle = slabGrad;
    ctx.beginPath();
    ctx.roundRect(plat.x, plat.y, plat.w, plat.h, 6);
    ctx.fill();

    // Bright white top snow rim
    ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
    ctx.beginPath();
    ctx.roundRect(plat.x + 2, plat.y, plat.w - 4, 5, 4);
    ctx.fill();
  }

  ctx.restore();
}

function drawDriftingFog() {
  ctx.save();
  for (const band of fogBands) {
    band.x += band.speed;
    if (band.x - band.radiusX > width) {
      band.x = -band.radiusX;
    } else if (band.x + band.radiusX < 0) {
      band.x = width + band.radiusX;
    }

    const fogGrad = ctx.createRadialGradient(
      band.x,
      band.y,
      band.radiusY * 0.2,
      band.x,
      band.y,
      band.radiusX
    );
    fogGrad.addColorStop(0, `rgba(216, 244, 255, ${band.alpha})`);
    fogGrad.addColorStop(0.6, `rgba(142, 214, 244, ${band.alpha * 0.5})`);
    fogGrad.addColorStop(1, "rgba(142, 214, 244, 0)");

    ctx.fillStyle = fogGrad;
    ctx.beginPath();
    ctx.ellipse(band.x, band.y, band.radiusX, band.radiusY, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawIceSparkles() {
  ctx.save();
  for (const s of iceSparkles) {
    const twinkle = Math.max(0, Math.sin(time * s.speed + s.phase));
    if (twinkle < 0.15) continue;

    const r = s.size * twinkle;
    ctx.strokeStyle = `rgba(226, 249, 255, ${(twinkle * 0.75).toFixed(2)})`;
    ctx.lineWidth = 1.2;

    ctx.beginPath();
    ctx.moveTo(s.x - r, s.y);
    ctx.lineTo(s.x + r, s.y);
    ctx.moveTo(s.x, s.y - r);
    ctx.lineTo(s.x, s.y + r);
    ctx.stroke();
  }
  ctx.restore();
}

function getLevelWeather() {
  switch (currentLevel) {
    case 1:
      return { windX: 0.25, snowSpeed: 1.0, fogAlpha: 0.12, stormStreaks: 0, iceParticles: 10 };
    case 2:
      return { windX: 0.95, snowSpeed: 1.25, fogAlpha: 0.22, stormStreaks: 4, iceParticles: 14 };
    case 3:
      return { windX: 1.65, snowSpeed: 1.45, fogAlpha: 0.28, stormStreaks: 8, iceParticles: 20 };
    case 4:
      return { windX: 2.8, snowSpeed: 1.85, fogAlpha: 0.38, stormStreaks: 16, iceParticles: 24 };
    case 5:
      return { windX: 3.4, snowSpeed: 2.1, fogAlpha: 0.42, stormStreaks: 22, iceParticles: 30 };
    default:
      return { windX: 0.4, snowSpeed: 1.0, fogAlpha: 0.15, stormStreaks: 0, iceParticles: 10 };
  }
}

function drawWindAndIceParticles() {
  const w = getLevelWeather();
  ctx.save();

  // Diagonal snowstorm wind streaks
  if (w.stormStreaks > 0) {
    ctx.strokeStyle = "rgba(224, 248, 255, 0.16)";
    ctx.lineWidth = 1.4;
    for (let i = 0; i < w.stormStreaks; i++) {
      const sx = ((i * 197 + time * (180 + w.windX * 90)) % (width + 120)) - 60;
      const sy = ((i * 113 + time * 95) % (height + 80)) - 40;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 26 + w.windX * 6, sy + 10);
      ctx.stroke();
    }
  }

  // Glowing ice particles floating in the glacier air
  for (let i = 0; i < w.iceParticles; i++) {
    const px = ((i * 151 + time * (18 + w.windX * 14)) % width);
    const py = ((i * 89 + Math.sin(time * 1.4 + i) * 28) % (height * 0.85));
    const glow = 0.45 + 0.55 * Math.sin(time * 3 + i);
    ctx.fillStyle = `rgba(130, 238, 255, ${(glow * 0.65).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(px, Math.abs(py), 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function updateAndDrawSnow() {
  if (!settings.showSnow) return;
  const w = getLevelWeather();

  for (const flake of snowflakes) {
    flake.y += flake.speedY * w.snowSpeed;
    flake.x += flake.speedX + w.windX + Math.sin(time * 0.8 + flake.y * 0.01) * 0.25;

    if (flake.y > height + 5) {
      flake.y = -5;
      flake.x = Math.random() * width;
    }
    if (flake.x > width + 5) {
      flake.x = -5;
    } else if (flake.x < -5) {
      flake.x = width + 5;
    }

    ctx.fillStyle = `rgba(240, 251, 255, ${flake.alpha})`;
    ctx.beginPath();
    ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function getMachinePosition() {
  const rightPlat = getRightPlatform();
  return {
    x: rightPlat.x + rightPlat.w * 0.55,
    y: rightPlat.y,
    w: 76,
    h: 104,
  };
}

function getFilamentPositions() {
  const m = getMachinePosition();
  const baseX = m.x + m.w / 2 + 22;
  const baseY = m.y - 14;
  return pyrometerMachine.slots.map((slot, idx) => ({
    ...slot,
    x: baseX + (idx % 2) * 26,
    y: baseY - Math.floor(idx / 2) * 32,
    r: 10,
  }));
}

function drawFilaments() {
  const filaments = getFilamentPositions();
  ctx.save();

  for (const f of filaments) {
    const isSelected = pyrometerMachine.selectedFilament === f.name;
    const glowPulse = 0.65 + 0.35 * Math.sin(time * 6);

    // Glowing aura when selected
    if (isSelected) {
      ctx.save();
      ctx.shadowColor = f.color;
      ctx.shadowBlur = 18 * glowPulse;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r + 4 + glowPulse * 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Filament crystal capsule
    ctx.save();
    ctx.shadowColor = f.color;
    ctx.shadowBlur = isSelected ? 16 : 7;
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Inner white highlight
    ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
    ctx.beginPath();
    ctx.arc(f.x - 3, f.y - 3, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function resetPuzzleSlots() {
  pyrometerMachine.slots.forEach((s) => {
    s.insertedColor = null;
  });
  pyrometerMachine.activated = false;
  pyrometerMachine.puzzleSolved = false;
  pyrometerMachine2.slots.forEach((s) => {
    s.insertedColor = null;
  });
  pyrometerMachine2.activated = false;
  pyrometerMachine2.puzzleSolved = false;
  pyrometerMachine3.slots.forEach((s) => {
    s.insertedColor = null;
  });
  pyrometerMachine3.activated = false;
  pyrometerMachine3.puzzleSolved = false;
  pyrometerMachine4.slots.forEach((s) => {
    s.insertedColor = null;
  });
  pyrometerMachine4.activated = false;
  pyrometerMachine4.puzzleSolved = false;
  pyrometerMachine.message = "Slots reset! Insert filaments to match the target.";
  pyrometerMachine.messageTimer = 2.5;
}

function checkPuzzleMatch() {
  const target = levels[currentLevel].target;
  const allFilled = pyrometerMachine.slots.every((s) => s.insertedColor !== null);

  if (!allFilled) {
    pyrometerMachine.message = "Fill all 4 slots before checking!";
    pyrometerMachine.messageTimer = 2.5;
    return;
  }

  const isMatch = pyrometerMachine.slots.every(
    (s, idx) => s.insertedColor === target[idx]
  );

  if (isMatch) {
    pyrometerMachine.activated = true;
    pyrometerMachine.puzzleSolved = true;
    pyrometerMachine.activationTime = time;
    tempSystem.current = 1.35; // Calibrates into the safe target range!
    tempSystem.targetReachedNotified = true;
    pyrometerMachine.message = "CORRECT MATCH! TARGET TEMPERATURE REACHED!";
    pyrometerMachine.messageTimer = 4.5;
    score += 100;
    if (currentLevel === 1) {
      levelCompleted = true;
      score += 50; // Speed bonus
      if (!completedLevels.includes(1)) completedLevels.push(1);
      if (unlockedLevel < 2) unlockedLevel = 2;
      saveProgress();
      updateLevelCardsUI();
    } else if (currentLevel === 2) {
      if (pyrometerMachine2.puzzleSolved) {
        levelCompleted = true;
        score += Math.ceil(level2Timer) * 2;
        if (!completedLevels.includes(2)) completedLevels.push(2);
        if (unlockedLevel < 3) unlockedLevel = 3;
        saveProgress();
        updateLevelCardsUI();
      } else {
        pyrometerMachine.message = "BRIDGE 1 SAFE! Now solve Machine 2!";
      }
    } else if (currentLevel === 3 || currentLevel === 4) {
      if (pyrometerMachine2.puzzleSolved && pyrometerMachine3.puzzleSolved) {
        levelCompleted = true;
        const tLeft = currentLevel === 3 ? level3Timer : level4Timer;
        score += Math.ceil(tLeft) * 2;
        if (!completedLevels.includes(currentLevel)) completedLevels.push(currentLevel);
        unlockedLevel = Math.max(unlockedLevel, currentLevel + 1);
        saveProgress();
        updateLevelCardsUI();
      } else {
        pyrometerMachine.message = "MACHINE 1 SOLVED! Solve Machines 2 & 3!";
      }
    }
    const hudScore = document.getElementById("hudScore");
    const hudTemp = document.getElementById("hudTemp");
    if (hudScore) hudScore.textContent = String(score);
    if (hudTemp) hudTemp.textContent = `${tempSystem.current.toFixed(2)} kT`;
  } else {
    pyrometerMachine.activated = false;
    pyrometerMachine.puzzleSolved = false;
    pyrometerMachine.message = "WRONG MATCH! TRY AGAIN!";
    pyrometerMachine.messageTimer = 3.5;
  }
}

function drawTargetComboDisplay() {
  const target = levels[currentLevel].target;
  const m = getMachinePosition();
  const boxW = 116;
  const boxH = 26;
  const boxX = m.x - boxW / 2;
  const boxY = m.y - m.h - 46;

  ctx.save();
  ctx.fillStyle = "rgba(6, 24, 44, 0.82)";
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 7);
  ctx.fill();
  ctx.strokeStyle = "rgba(164, 228, 255, 0.55)";
  ctx.lineWidth = 1;
  ctx.stroke();

  target.forEach((colorName, idx) => {
    const cx = boxX + 20 + idx * 25;
    const cy = boxY + boxH / 2;
    ctx.fillStyle = filamentColors[colorName];
    ctx.beginPath();
    ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function resetGame() {
  iceCore.health = iceCore.maxHealth;
  iceCore.isGameOver = false;
  iceCore.droplets = [];
  player.health = player.maxHealth;
  player.damageFlash = 0;
  player.invulnTimer = 0;
  levelCompleted = false;
  level2Timer = 90;
  level3Timer = 75;
  level4Timer = 65;
  level5Timer = 55;
  tempSystem.current = 0.85;
  tempSystem.targetReachedNotified = false;
  score = 0;
  resetPuzzleSlots();
  const hudScore = document.getElementById("hudScore");
  const hudTemp = document.getElementById("hudTemp");
  if (hudScore) hudScore.textContent = "0";
  if (hudTemp) hudTemp.textContent = `${tempSystem.current.toFixed(2)} kT`;
}

function getMachine2Position() {
  const leftPlat = getLeftPlatform();
  return {
    x: leftPlat.x + leftPlat.w * 0.45,
    y: leftPlat.y,
    w: 76,
    h: 104,
  };
}

function checkPuzzle2Match() {
  const target = levels[2].target2;
  const allFilled = pyrometerMachine2.slots.every((s) => s.insertedColor !== null);
  if (!allFilled) {
    pyrometerMachine.message = "Fill all 4 slots on Machine 2!";
    pyrometerMachine.messageTimer = 2.5;
    return;
  }
  const isMatch = pyrometerMachine2.slots.every((s, idx) => s.insertedColor === target[idx]);
  if (isMatch) {
    pyrometerMachine2.activated = true;
    pyrometerMachine2.puzzleSolved = true;
    score += 100;
    const hudScore = document.getElementById("hudScore");
    if (hudScore) hudScore.textContent = String(score);
    if (pyrometerMachine.puzzleSolved) {
      levelCompleted = true;
      if (currentLevel >= unlockedLevel && currentLevel < 3) {
        unlockedLevel = 3;
      }
      pyrometerMachine.message = "BOTH BRIDGES SAFE! LEVEL 2 COMPLETED!";
    } else {
      pyrometerMachine.message = "BRIDGE 2 SAFE! Now solve Machine 1!";
    }
    pyrometerMachine.messageTimer = 4.0;
  } else {
    pyrometerMachine2.activated = false;
    pyrometerMachine2.puzzleSolved = false;
    pyrometerMachine.message = "MACHINE 2: WRONG MATCH! TRY AGAIN!";
    pyrometerMachine.messageTimer = 3.0;
  }
}

function getMachine3Position() {
  return {
    x: width * 0.49,
    y: height * 0.67,
    w: 76,
    h: 104,
  };
}

function checkPuzzle3Match() {
  const target = levels[3].target3;
  const allFilled = pyrometerMachine3.slots.every((s) => s.insertedColor !== null);
  if (!allFilled) {
    pyrometerMachine.message = "Fill all 4 slots on Machine 3!";
    pyrometerMachine.messageTimer = 2.5;
    return;
  }
  const isMatch = pyrometerMachine3.slots.every((s, idx) => s.insertedColor === target[idx]);
  if (isMatch) {
    pyrometerMachine3.activated = true;
    pyrometerMachine3.puzzleSolved = true;
    score += 100;
    const hudScore = document.getElementById("hudScore");
    if (hudScore) hudScore.textContent = String(score);
    if (pyrometerMachine.puzzleSolved && pyrometerMachine2.puzzleSolved) {
      levelCompleted = true;
      unlockedLevel = 4;
      pyrometerMachine.message = "ALL 3 CORES SAFE! LEVEL 3 COMPLETED!";
    } else {
      pyrometerMachine.message = "MACHINE 3 SOLVED! Finish remaining machines!";
    }
    pyrometerMachine.messageTimer = 4.0;
  } else {
    pyrometerMachine3.activated = false;
    pyrometerMachine3.puzzleSolved = false;
    pyrometerMachine.message = "MACHINE 3: WRONG MATCH! TRY AGAIN!";
    pyrometerMachine.messageTimer = 3.0;
  }
}

const snowHazards = [
  { x: 180, y: 120, vx: 65, vy: 110, r: 12 },
  { x: 520, y: 60, vx: -75, vy: 125, r: 14 },
  { x: 820, y: 160, vx: 55, vy: 105, r: 12 },
];

function getMachine4Position() {
  return {
    x: width * 0.78,
    y: height * 0.56,
    w: 76,
    h: 104,
  };
}

function checkPuzzle4Match() {
  const target = levels[5].target4;
  const allFilled = pyrometerMachine4.slots.every((s) => s.insertedColor !== null);
  if (!allFilled) {
    pyrometerMachine.message = "Fill all 4 slots on Machine 4!";
    pyrometerMachine.messageTimer = 2.5;
    return;
  }
  const isMatch = pyrometerMachine4.slots.every((s, idx) => s.insertedColor === target[idx]);
  if (isMatch) {
    pyrometerMachine4.activated = true;
    pyrometerMachine4.puzzleSolved = true;
    score += 100;
    const hudScore = document.getElementById("hudScore");
    if (hudScore) hudScore.textContent = String(score);
    if (
      pyrometerMachine.puzzleSolved &&
      pyrometerMachine2.puzzleSolved &&
      pyrometerMachine3.puzzleSolved
    ) {
      levelCompleted = true;
      pyrometerMachine.message = "YOU ARE THE GLACIER MASTER!";
    } else {
      pyrometerMachine.message = "MACHINE 4 SOLVED! Finish remaining machines!";
    }
    pyrometerMachine.messageTimer = 4.0;
  } else {
    pyrometerMachine4.activated = false;
    pyrometerMachine4.puzzleSolved = false;
    pyrometerMachine.message = "MACHINE 4: WRONG MATCH! TRY AGAIN!";
    pyrometerMachine.messageTimer = 3.0;
  }
}

function drawLevel5Elements(dt) {
  if (currentLevel !== 5) return;
  const inGame = screens.gameScreen && !screens.gameScreen.classList.contains("hidden");
  if (!inGame || levelCompleted || iceCore.isGameOver) return;

  // Challenging 55s countdown timer
  level5Timer = Math.max(0, level5Timer - dt);
  if (level5Timer <= 0) {
    iceCore.isGameOver = true;
  }

  ctx.save();
  ctx.fillStyle = "rgba(6, 24, 44, 0.85)";
  ctx.beginPath();
  ctx.roundRect(width / 2 - 70, 92, 140, 30, 8);
  ctx.fill();
  ctx.strokeStyle = level5Timer <= 15 ? "#ff4d5a" : "#7ee3ff";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = level5Timer <= 15 ? "#ff4d5a" : "#e8f8ff";
  ctx.font = "bold 14px 'Segoe UI', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(`TIME: ${Math.ceil(level5Timer)}s`, width / 2, 107);

  // Draw Machine 4 (Upper Summit)
  const m = getMachine4Position();
  const x = m.x - m.w / 2;
  const y = m.y - m.h;
  ctx.fillStyle = pyrometerMachine4.activated ? "#1f6f8b" : "#123552";
  ctx.beginPath();
  ctx.roundRect(x, y, m.w, m.h, 10);
  ctx.fill();
  ctx.strokeStyle = pyrometerMachine4.activated ? "#47f08e" : "#8ce4ff";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#061b2e";
  ctx.fillRect(x + 10, y + 12, m.w - 20, 24);
  ctx.fillStyle = pyrometerMachine4.activated ? "#47f08e" : "#7ee3ff";
  ctx.font = "bold 11px 'Segoe UI', sans-serif";
  ctx.fillText(pyrometerMachine4.activated ? "2.10 kT" : "0.85 kT", m.x, y + 24);

  pyrometerMachine4.slots.forEach((slot, idx) => {
    const sx = x + 13 + idx * 15;
    const sy = y + 50;
    ctx.fillStyle = slot.insertedColor ? filamentColors[slot.insertedColor] : "#163854";
    ctx.beginPath();
    ctx.arc(sx, sy, 4.2, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = "rgba(6, 24, 44, 0.82)";
  ctx.beginPath();
  ctx.roundRect(m.x - 58, y - 40, 116, 24, 6);
  ctx.fill();
  levels[5].target4.forEach((c, idx) => {
    ctx.fillStyle = filamentColors[c];
    ctx.beginPath();
    ctx.arc(m.x - 38 + idx * 25, y - 28, 5, 0, Math.PI * 2);
    ctx.fill();
  });

  // 4th fragile ice core
  const cx = width * 0.34;
  const cy = height * 0.48;
  ctx.fillStyle = "#7be4ff";
  ctx.beginPath();
  ctx.moveTo(cx, cy - 22);
  ctx.lineTo(cx + 14, cy);
  ctx.lineTo(cx, cy + 24);
  ctx.lineTo(cx - 14, cy);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#e8f8ff";
  ctx.font = "bold 10px 'Segoe UI', sans-serif";
  ctx.fillText(`Core 4: ${Math.ceil(iceCore.health)}%`, cx, cy - 30);

  ctx.restore();
}

function drawLevel4Elements(dt) {
  if (currentLevel !== 4) return;
  const inGame = screens.gameScreen && !screens.gameScreen.classList.contains("hidden");
  if (!inGame || levelCompleted || iceCore.isGameOver) return;

  // Countdown timer (65s)
  level4Timer = Math.max(0, level4Timer - dt);
  if (level4Timer <= 0) {
    iceCore.isGameOver = true;
  }

  ctx.save();
  // Timer badge
  ctx.fillStyle = "rgba(6, 24, 44, 0.85)";
  ctx.beginPath();
  ctx.roundRect(width / 2 - 70, 92, 140, 30, 8);
  ctx.fill();
  ctx.strokeStyle = level4Timer <= 15 ? "#ff4d5a" : "#7ee3ff";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = level4Timer <= 15 ? "#ff4d5a" : "#e8f8ff";
  ctx.font = "bold 14px 'Segoe UI', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(`TIME: ${Math.ceil(level4Timer)}s`, width / 2, 107);

  // Moving snow hazards & snow cornices
  for (const h of snowHazards) {
    h.x += h.vx * dt;
    h.y += h.vy * dt;
    if (h.y > height * 0.88) {
      h.y = -20;
      h.x = Math.random() * width;
    }
    if (h.x > width + 20) h.x = -20;
    if (h.x < -20) h.x = width + 20;

    // Draw snowball / cornice hazard
    ctx.fillStyle = "#e8f8ff";
    ctx.beginPath();
    ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#7ee3ff";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Player collision check
    if (
      player.invulnTimer <= 0 &&
      Math.hypot(player.x - h.x, player.y - 25 - h.y) < h.r + 16
    ) {
      h.y = -20;
      h.x = Math.random() * width;
      player.health = Math.max(0, player.health - 20);
      player.damageFlash = 0.45;
      player.invulnTimer = 0.8;
      pyrometerMachine.message = "HIT BY SNOW HAZARD! -20% HEALTH!";
      pyrometerMachine.messageTimer = 2.0;
      if (player.health <= 0) iceCore.isGameOver = true;
    }
  }

  // Strong drifting blizzard fog that temporarily hides temperature targets
  const fogX = ((time * 95) % (width + 360)) - 180;
  const fogGrad = ctx.createRadialGradient(fogX, height * 0.52, 20, fogX, height * 0.52, 190);
  fogGrad.addColorStop(0, "rgba(220, 246, 255, 0.88)");
  fogGrad.addColorStop(1, "rgba(220, 246, 255, 0)");
  ctx.fillStyle = fogGrad;
  ctx.beginPath();
  ctx.ellipse(fogX, height * 0.52, 190, 65, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawLevel3Elements(dt) {
  if (currentLevel !== 3) return;
  const inGame = screens.gameScreen && !screens.gameScreen.classList.contains("hidden");
  if (!inGame || levelCompleted || iceCore.isGameOver) return;

  // Countdown timer (75s)
  level3Timer = Math.max(0, level3Timer - dt);
  if (level3Timer <= 0) {
    iceCore.isGameOver = true;
  }

  ctx.save();
  // Timer badge
  ctx.fillStyle = "rgba(6, 24, 44, 0.85)";
  ctx.beginPath();
  ctx.roundRect(width / 2 - 70, 92, 140, 30, 8);
  ctx.fill();
  ctx.strokeStyle = level3Timer <= 15 ? "#ff4d5a" : "#7ee3ff";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = level3Timer <= 15 ? "#ff4d5a" : "#e8f8ff";
  ctx.font = "bold 14px 'Segoe UI', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(`TIME: ${Math.ceil(level3Timer)}s`, width / 2, 107);

  // Draw Machine 2 (Left) & Machine 3 (Center)
  const extraMachines = [
    { pos: getMachine2Position(), machine: pyrometerMachine2, target: levels[3].target2, temp: "1.65 kT" },
    { pos: getMachine3Position(), machine: pyrometerMachine3, target: levels[3].target3, temp: "1.90 kT" },
  ];

  for (const item of extraMachines) {
    const m = item.pos;
    const x = m.x - m.w / 2;
    const y = m.y - m.h;
    ctx.fillStyle = item.machine.activated ? "#1f6f8b" : "#123552";
    ctx.beginPath();
    ctx.roundRect(x, y, m.w, m.h, 10);
    ctx.fill();
    ctx.strokeStyle = item.machine.activated ? "#47f08e" : "#8ce4ff";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#061b2e";
    ctx.fillRect(x + 10, y + 12, m.w - 20, 24);
    ctx.fillStyle = item.machine.activated ? "#47f08e" : "#7ee3ff";
    ctx.font = "bold 11px 'Segoe UI', sans-serif";
    ctx.fillText(item.machine.activated ? item.temp : "0.85 kT", m.x, y + 24);

    item.machine.slots.forEach((slot, idx) => {
      const sx = x + 13 + idx * 15;
      const sy = y + 50;
      ctx.fillStyle = slot.insertedColor ? filamentColors[slot.insertedColor] : "#163854";
      ctx.beginPath();
      ctx.arc(sx, sy, 4.2, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.fillStyle = "rgba(6, 24, 44, 0.82)";
    ctx.beginPath();
    ctx.roundRect(m.x - 58, y - 40, 116, 24, 6);
    ctx.fill();
    item.target.forEach((c, idx) => {
      ctx.fillStyle = filamentColors[c];
      ctx.beginPath();
      ctx.arc(m.x - 38 + idx * 25, y - 28, 5, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Draw 2 additional fragile ice cores (Core 2 & Core 3)
  [width * 0.49, width * 0.86].forEach((cx, idx) => {
    const cy = height * 0.52;
    ctx.fillStyle = "#7be4ff";
    ctx.beginPath();
    ctx.moveTo(cx, cy - 22);
    ctx.lineTo(cx + 14, cy);
    ctx.lineTo(cx, cy + 24);
    ctx.lineTo(cx - 14, cy);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#e8f8ff";
    ctx.font = "bold 10px 'Segoe UI', sans-serif";
    ctx.fillText(`Core ${idx + 2}: ${Math.ceil(iceCore.health)}%`, cx, cy - 30);
  });

  ctx.restore();
}

function drawLevel2Elements(dt) {
  if (currentLevel !== 2) return;
  const inGame = screens.gameScreen && !screens.gameScreen.classList.contains("hidden");
  if (!inGame || levelCompleted || iceCore.isGameOver) return;

  // Countdown timer
  level2Timer = Math.max(0, level2Timer - dt);
  if (level2Timer <= 0) {
    iceCore.isGameOver = true;
  }

  // Draw countdown timer badge at top-center
  ctx.save();
  ctx.fillStyle = "rgba(6, 24, 44, 0.85)";
  ctx.beginPath();
  ctx.roundRect(width / 2 - 70, 92, 140, 30, 8);
  ctx.fill();
  ctx.strokeStyle = level2Timer <= 15 ? "#ff4d5a" : "#7ee3ff";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = level2Timer <= 15 ? "#ff4d5a" : "#e8f8ff";
  ctx.font = "bold 14px 'Segoe UI', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(`TIME: ${Math.ceil(level2Timer)}s`, width / 2, 107);

  // Draw Machine 2 on the left platform
  const m = getMachine2Position();
  const x = m.x - m.w / 2;
  const y = m.y - m.h;
  ctx.fillStyle = pyrometerMachine2.activated ? "#1f6f8b" : "#123552";
  ctx.beginPath();
  ctx.roundRect(x, y, m.w, m.h, 10);
  ctx.fill();
  ctx.strokeStyle = pyrometerMachine2.activated ? "#47f08e" : "#8ce4ff";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#061b2e";
  ctx.fillRect(x + 10, y + 12, m.w - 20, 24);
  ctx.fillStyle = pyrometerMachine2.activated ? "#47f08e" : "#7ee3ff";
  ctx.font = "bold 11px 'Segoe UI', sans-serif";
  ctx.fillText(pyrometerMachine2.activated ? "1.65 kT" : "0.85 kT", m.x, y + 24);

  // Machine 2 slots
  pyrometerMachine2.slots.forEach((slot, idx) => {
    const sx = x + 13 + idx * 15;
    const sy = y + 50;
    ctx.fillStyle = slot.insertedColor ? filamentColors[slot.insertedColor] : "#163854";
    ctx.beginPath();
    ctx.arc(sx, sy, 4.2, 0, Math.PI * 2);
    ctx.fill();
  });

  // Target 2 indicator above Machine 2
  const t2 = levels[2].target2;
  ctx.fillStyle = "rgba(6, 24, 44, 0.82)";
  ctx.beginPath();
  ctx.roundRect(m.x - 58, y - 40, 116, 24, 6);
  ctx.fill();
  t2.forEach((c, idx) => {
    ctx.fillStyle = filamentColors[c];
    ctx.beginPath();
    ctx.arc(m.x - 38 + idx * 25, y - 28, 5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Drifting fog that periodically covers target indicators
  const fogX = ((time * 55) % (width + 260)) - 130;
  const fogGrad = ctx.createRadialGradient(fogX, y - 34, 10, fogX, y - 34, 120);
  fogGrad.addColorStop(0, "rgba(216, 244, 255, 0.78)");
  fogGrad.addColorStop(1, "rgba(216, 244, 255, 0)");
  ctx.fillStyle = fogGrad;
  ctx.beginPath();
  ctx.ellipse(fogX, y - 34, 120, 32, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function getNextLevelButtonBounds() {
  return {
    x: width / 2 - 90,
    y: height / 2 + 28,
    w: 180,
    h: 44,
  };
}

function getResumeButtonBounds() {
  return {
    x: width / 2 - 80,
    y: height / 2 + 16,
    w: 160,
    h: 44,
  };
}

function drawPauseOverlay() {
  if (!isPaused || levelCompleted || iceCore.isGameOver) return;

  ctx.save();
  ctx.fillStyle = "rgba(4, 14, 28, 0.72)";
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = "#7ee3ff";
  ctx.font = "bold 40px 'Segoe UI', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("PAUSED", width / 2, height / 2 - 30);

  const btn = getResumeButtonBounds();
  ctx.fillStyle = "#1f8a5b";
  ctx.beginPath();
  ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 10);
  ctx.fill();
  ctx.strokeStyle = "#9effc6";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 16px 'Segoe UI', sans-serif";
  ctx.fillText("RESUME", width / 2, btn.y + btn.h / 2);
  ctx.restore();
}

function drawLevelCompletedOverlay() {
  if (!levelCompleted) return;

  ctx.save();
  ctx.fillStyle = "rgba(4, 18, 34, 0.78)";
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = "#47f08e";
  ctx.font = "bold 40px 'Segoe UI', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(
    currentLevel === 5 ? "FINAL LEVEL COMPLETED!" : "LEVEL COMPLETED!",
    width / 2,
    height / 2 - 44
  );

  ctx.fillStyle = "#e8f8ff";
  ctx.font = "16px 'Segoe UI', sans-serif";
  const subText =
    currentLevel === 5
      ? `YOU ARE THE GLACIER MASTER! | FINAL SCORE: ${score}`
      : currentLevel < 5
      ? `Level ${currentLevel}: ${levels[currentLevel].name} Cleared! Level ${currentLevel + 1} Unlocked!`
      : `All Glacier Sectors Stabilized!`;
  ctx.fillText(subText, width / 2, height / 2 - 4);

  if (currentLevel < 3) {
    const btn = getNextLevelButtonBounds();
    ctx.fillStyle = "#1f8a5b";
    ctx.beginPath();
    ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 10);
    ctx.fill();
    ctx.strokeStyle = "#9effc6";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 16px 'Segoe UI', sans-serif";
    ctx.fillText(`PLAY LEVEL ${currentLevel + 1}`, width / 2, btn.y + btn.h / 2);
  }
  ctx.restore();
}

function drawBeginnerInstructions() {
  const inGame = screens.gameScreen && !screens.gameScreen.classList.contains("hidden");
  if (!inGame || currentLevel !== 1 || levelCompleted || iceCore.isGameOver) return;

  ctx.save();
  const text = "HOW TO PLAY: Walk [A/D] | Jump [Space] | Click Filaments -> Click Machine Slots | Activate [E]";
  const boxW = Math.min(620, width * 0.92);
  const boxH = 30;
  const boxX = (width - boxW) / 2;
  const boxY = 92;

  ctx.fillStyle = "rgba(6, 24, 44, 0.78)";
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 8);
  ctx.fill();
  ctx.strokeStyle = "rgba(126, 227, 255, 0.45)";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = "#d4f4ff";
  ctx.font = "600 12px 'Segoe UI', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, width / 2, boxY + boxH / 2);
  ctx.restore();
}

function updateIceCore(dt) {
  const inGame = screens.gameScreen && !screens.gameScreen.classList.contains("hidden");
  if (!inGame || iceCore.isGameOver) return;

  const isTooHigh = tempSystem.current > tempSystem.safeMax;
  const isSafe =
    tempSystem.current >= tempSystem.safeMin &&
    tempSystem.current <= tempSystem.safeMax;

  if (isTooHigh) {
    // Melt rapidly when temperature is too high
    iceCore.health = Math.max(0, iceCore.health - 9 * dt);
    if (Math.random() < 0.35) {
      iceCore.droplets.push({
        x: width * 0.19 + (Math.random() * 26 - 13),
        y: height * 0.62 + 16,
        vy: 45 + Math.random() * 45,
        alpha: 0.9,
      });
    }
  } else if (isSafe && iceCore.health < iceCore.maxHealth) {
    // Slowly stabilize / recover when temperature returns to safe range
    iceCore.health = Math.min(iceCore.maxHealth, iceCore.health + 2 * dt);
  }

  // Update melting droplets
  for (let i = iceCore.droplets.length - 1; i >= 0; i--) {
    const d = iceCore.droplets[i];
    d.y += d.vy * dt;
    d.alpha -= 0.9 * dt;
    if (d.alpha <= 0 || d.y > height * 0.85) {
      iceCore.droplets.splice(i, 1);
    }
  }

  if (iceCore.health <= 0) {
    iceCore.health = 0;
    iceCore.isGameOver = true;
  }
}

function drawIceCore() {
  const cx = width * 0.19;
  const cy = height * 0.62;
  const healthRatio = iceCore.health / iceCore.maxHealth;
  const scale = 0.55 + 0.45 * healthRatio;
  const pulse = 0.6 + 0.4 * Math.sin(time * 3);

  ctx.save();

  // Outer glowing frost aura
  const aura = ctx.createRadialGradient(cx, cy, 8, cx, cy, 64 * scale);
  aura.addColorStop(0, "rgba(130, 238, 255, 0.55)");
  aura.addColorStop(1, "rgba(130, 238, 255, 0)");
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(cx, cy, 64 * scale, 0, Math.PI * 2);
  ctx.fill();

  // Faceted glowing ice core crystal
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  const coreGrad = ctx.createLinearGradient(-22, -32, 22, 32);
  coreGrad.addColorStop(0, "#ffffff");
  coreGrad.addColorStop(0.5, "#7be4ff");
  coreGrad.addColorStop(1, "#2a8ec4");
  ctx.fillStyle = coreGrad;
  ctx.shadowColor = "#7be4ff";
  ctx.shadowBlur = 16 * pulse;
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(22, -10);
  ctx.lineTo(16, 26);
  ctx.lineTo(0, 36);
  ctx.lineTo(-16, 26);
  ctx.lineTo(-22, -10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Melting water droplets animation
  for (const d of iceCore.droplets) {
    ctx.fillStyle = `rgba(140, 232, 255, ${d.alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(d.x, d.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ice Core Health Bar
  const barW = 110;
  const barH = 10;
  const barX = cx - barW / 2;
  const barY = cy - 58;
  ctx.fillStyle = "rgba(6, 24, 44, 0.82)";
  ctx.beginPath();
  ctx.roundRect(barX - 4, barY - 18, barW + 8, 32, 6);
  ctx.fill();

  ctx.fillStyle = "#e8f8ff";
  ctx.font = "bold 11px 'Segoe UI', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`Ice Core: ${Math.ceil(iceCore.health)}%`, cx, barY - 6);

  ctx.fillStyle = "#0b2238";
  ctx.fillRect(barX, barY, barW, barH);
  ctx.fillStyle =
    iceCore.health > 35 ? "#42c6ff" : "#ff4d5a";
  ctx.fillRect(barX, barY, barW * healthRatio, barH);

  // Weak warning
  if (iceCore.health <= 35 && iceCore.health > 0) {
    ctx.fillStyle = `rgba(255, 77, 90, ${(0.7 + 0.3 * Math.sin(time * 8)).toFixed(2)})`;
    ctx.font = "bold 12px 'Segoe UI', sans-serif";
    ctx.fillText("WARNING: ICE CORE WEAK!", cx, cy + 52);
  }

  ctx.restore();
}

function getRestartButtonBounds() {
  return {
    x: width / 2 - 80,
    y: height / 2 + 24,
    w: 160,
    h: 44,
  };
}

function drawGameOverOverlay() {
  if (!iceCore.isGameOver) return;

  ctx.save();
  ctx.fillStyle = "rgba(4, 14, 28, 0.78)";
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = "#ff4d5a";
  ctx.font = "bold 42px 'Segoe UI', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("GAME OVER", width / 2, height / 2 - 36);

  ctx.fillStyle = "#d8f4ff";
  ctx.font = "16px 'Segoe UI', sans-serif";
  ctx.fillText("The fragile ice core melted completely!", width / 2, height / 2);

  const btn = getRestartButtonBounds();
  ctx.fillStyle = "#187bcd";
  ctx.beginPath();
  ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 10);
  ctx.fill();
  ctx.strokeStyle = "#b8ecff";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 16px 'Segoe UI', sans-serif";
  ctx.fillText("RESTART", width / 2, btn.y + btn.h / 2);
  ctx.restore();
}

function getTemperatureStatus() {
  if (tempSystem.current < tempSystem.safeMin) {
    return { label: "TOO LOW", color: "#42c6ff" };
  }
  if (tempSystem.current > tempSystem.safeMax) {
    return { label: "TOO HIGH", color: "#ff4d5a" };
  }
  return { label: "SAFE / CORRECT", color: "#47f08e" };
}

function adjustTemperature(delta) {
  tempSystem.current = Math.max(
    tempSystem.min,
    Math.min(tempSystem.max, Number((tempSystem.current + delta).toFixed(2)))
  );

  const hudTemp = document.getElementById("hudTemp");
  if (hudTemp) {
    hudTemp.textContent = `${tempSystem.current.toFixed(2)} kT`;
  }

  const inSafe =
    tempSystem.current >= tempSystem.safeMin &&
    tempSystem.current <= tempSystem.safeMax;

  if (inSafe && !tempSystem.targetReachedNotified) {
    tempSystem.targetReachedNotified = true;
    pyrometerMachine.message = "TARGET TEMPERATURE REACHED!";
    pyrometerMachine.messageTimer = 3.5;
  } else if (!inSafe) {
    tempSystem.targetReachedNotified = false;
  }
}

function getTempMeterBounds() {
  return {
    x: width - 250,
    y: height - 120,
    w: 230,
    h: 96,
  };
}

function drawTemperatureMeter() {
  const b = getTempMeterBounds();
  const status = getTemperatureStatus();

  ctx.save();
  ctx.fillStyle = "rgba(8, 30, 52, 0.85)";
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  ctx.strokeStyle = status.color;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Header: Kilo Temperature + Status Indicator
  ctx.fillStyle = "#e8f8ff";
  ctx.font = "bold 13px 'Segoe UI', sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(`Kilo Temp: ${tempSystem.current.toFixed(2)} kT`, b.x + 14, b.y + 20);

  // Colored indicator dot
  ctx.fillStyle = status.color;
  ctx.beginPath();
  ctx.arc(b.x + b.w - 20, b.y + 20, 6, 0, Math.PI * 2);
  ctx.fill();

  // Safe range label
  ctx.fillStyle = "#9fe0f7";
  ctx.font = "11px 'Segoe UI', sans-serif";
  ctx.fillText(
    `Safe Range: ${tempSystem.safeMin.toFixed(2)} - ${tempSystem.safeMax.toFixed(2)} kT`,
    b.x + 14,
    b.y + 38
  );

  // Meter bar background
  const barX = b.x + 14;
  const barY = b.y + 52;
  const barW = b.w - 28;
  const barH = 10;
  ctx.fillStyle = "#0b2238";
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, barH, 5);
  ctx.fill();

  // Safe zone highlight on the meter bar
  const safeStartRatio = (tempSystem.safeMin - tempSystem.min) / (tempSystem.max - tempSystem.min);
  const safeEndRatio = (tempSystem.safeMax - tempSystem.min) / (tempSystem.max - tempSystem.min);
  ctx.fillStyle = "rgba(71, 240, 142, 0.35)";
  ctx.fillRect(
    barX + safeStartRatio * barW,
    barY,
    (safeEndRatio - safeStartRatio) * barW,
    barH
  );

  // Current temperature fill
  const fillRatio = (tempSystem.current - tempSystem.min) / (tempSystem.max - tempSystem.min);
  ctx.fillStyle = status.color;
  ctx.beginPath();
  ctx.roundRect(barX, barY, Math.max(6, fillRatio * barW), barH, 5);
  ctx.fill();

  // Interactive - and + buttons
  const minusBtn = { x: b.x + 14, y: b.y + 68, w: 34, h: 20 };
  const plusBtn = { x: b.x + b.w - 48, y: b.y + 68, w: 34, h: 20 };

  [
    { btn: minusBtn, label: "-" },
    { btn: plusBtn, label: "+" },
  ].forEach(({ btn, label }) => {
    ctx.fillStyle = "#184e77";
    ctx.beginPath();
    ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 5);
    ctx.fill();
    ctx.strokeStyle = "#8ce4ff";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 14px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(label, btn.x + btn.w / 2, btn.y + btn.h / 2 + 1);
  });

  // Status text in center between buttons
  ctx.fillStyle = status.color;
  ctx.font = "bold 11px 'Segoe UI', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(status.label, b.x + b.w / 2, b.y + 78);

  ctx.restore();
}

function drawPlayerHealthBar(dt) {
  const inGame = screens.gameScreen && !screens.gameScreen.classList.contains("hidden");
  if (!inGame) return;

  if (player.damageFlash > 0) player.damageFlash = Math.max(0, player.damageFlash - dt);
  if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);

  ctx.save();
  // Visual damage flash overlay
  if (player.damageFlash > 0) {
    ctx.fillStyle = `rgba(255, 50, 70, ${(player.damageFlash * 0.55).toFixed(2)})`;
    ctx.fillRect(0, 0, width, height);
  }

  // Player Health Bar (top-left)
  const bx = 20;
  const by = 92;
  const bw = 170;
  const bh = 12;
  const ratio = player.health / player.maxHealth;

  ctx.fillStyle = "rgba(6, 24, 44, 0.85)";
  ctx.beginPath();
  ctx.roundRect(bx - 6, by - 20, bw + 12, 38, 8);
  ctx.fill();
  ctx.strokeStyle = player.health <= 30 ? "#ff4d5a" : "#7ee3ff";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = "#e8f8ff";
  ctx.font = "bold 11px 'Segoe UI', sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(`Player Health: ${Math.ceil(player.health)}%`, bx, by - 6);

  ctx.fillStyle = "#0b2238";
  ctx.fillRect(bx, by, bw, bh);
  ctx.fillStyle = player.health <= 30 ? "#ff4d5a" : "#47f08e";
  ctx.fillRect(bx, by, bw * ratio, bh);

  // Low health warning
  if (player.health <= 30 && player.health > 0) {
    ctx.fillStyle = `rgba(255, 77, 90, ${(0.7 + 0.3 * Math.sin(time * 8)).toFixed(2)})`;
    ctx.font = "bold 12px 'Segoe UI', sans-serif";
    ctx.fillText("WARNING: LOW HEALTH!", bx, by + 28);
  }
  ctx.restore();
}

function drawSelectedFilamentBadge() {
  const sel = pyrometerMachine.selectedFilament;
  if (!sel) return;

  const slot = pyrometerMachine.slots.find((s) => s.name === sel);
  if (!slot) return;

  ctx.save();
  const boxW = 210;
  const boxH = 34;
  const boxX = 20;
  const boxY = height - 54;

  ctx.fillStyle = "rgba(8, 30, 52, 0.82)";
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 8);
  ctx.fill();
  ctx.strokeStyle = slot.color;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.fillStyle = slot.color;
  ctx.beginPath();
  ctx.arc(boxX + 18, boxY + boxH / 2, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#e8f8ff";
  ctx.font = "600 13px 'Segoe UI', sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(`Selected: ${sel.toUpperCase()}`, boxX + 32, boxY + boxH / 2);
  ctx.restore();
}

function isPlayerNearMachine() {
  const m = getMachinePosition();
  return Math.abs(player.x - m.x) <= 75 && Math.abs(player.y - m.y) <= 60;
}

function activatePyrometerMachine() {
  if (!isPlayerNearMachine()) return;
  pyrometerMachine.activated = !pyrometerMachine.activated;
  pyrometerMachine.activationTime = time;
  pyrometerMachine.messageTimer = 4.0;
  pyrometerMachine.message = pyrometerMachine.activated
    ? "Pyrometer Activated! Thermal Core Calibrated."
    : "Pyrometer Standby Mode.";

  const hudTemp = document.getElementById("hudTemp");
  const hudStatus = document.getElementById("gameStatusText");
  if (hudTemp) {
    hudTemp.textContent = pyrometerMachine.activated ? "+18.5°C" : levels[currentLevel].temp;
  }
  if (hudStatus) {
    hudStatus.textContent = pyrometerMachine.message;
  }
}

function drawPyrometerMachine() {
  const m = getMachinePosition();
  const x = m.x - m.w / 2;
  const y = m.y - m.h;
  const active = pyrometerMachine.activated;
  const pulse = 0.55 + 0.45 * Math.sin(time * (active ? 6 : 2.5));

  ctx.save();

  // Ambient glowing aura behind the frozen futuristic machine
  const aura = ctx.createRadialGradient(
    m.x,
    y + m.h * 0.45,
    10,
    m.x,
    y + m.h * 0.45,
    active ? 110 : 72
  );
  aura.addColorStop(0, active ? "rgba(94, 231, 255, 0.38)" : "rgba(94, 231, 255, 0.16)");
  aura.addColorStop(1, "rgba(94, 231, 255, 0)");
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(m.x, y + m.h * 0.45, active ? 110 : 72, 0, Math.PI * 2);
  ctx.fill();

  // Thermal scan beam when activated
  if (active) {
    const beamGrad = ctx.createLinearGradient(m.x, y - 40, m.x, y - 200);
    beamGrad.addColorStop(0, "rgba(102, 236, 255, 0.45)");
    beamGrad.addColorStop(1, "rgba(102, 236, 255, 0)");
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(m.x - 10, y - 16);
    ctx.lineTo(m.x + 10, y - 16);
    ctx.lineTo(m.x + 34, y - 190);
    ctx.lineTo(m.x - 34, y - 190);
    ctx.closePath();
    ctx.fill();
  }

  // Top futuristic thermal dish / antenna
  ctx.strokeStyle = "#8ce4ff";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(m.x, y);
  ctx.lineTo(m.x, y - 18);
  ctx.stroke();

  ctx.fillStyle = active ? "#72f5ff" : "#4ea8c8";
  ctx.beginPath();
  ctx.arc(m.x, y - 20, 5.5, 0, Math.PI * 2);
  ctx.fill();

  // Main frozen futuristic chassis
  const bodyGrad = ctx.createLinearGradient(x, y, x + m.w, y + m.h);
  bodyGrad.addColorStop(0, "#d8f4ff");
  bodyGrad.addColorStop(0.25, "#3a7ca5");
  bodyGrad.addColorStop(1, "#123552");
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.roundRect(x, y, m.w, m.h, 10);
  ctx.fill();

  // Frosted outer trim border
  ctx.strokeStyle = active ? "rgba(164, 244, 255, 0.95)" : "rgba(164, 228, 255, 0.55)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Ice base pedestal
  ctx.fillStyle = "#b8ecff";
  ctx.beginPath();
  ctx.roundRect(x - 6, m.y - 10, m.w + 12, 10, 4);
  ctx.fill();

  // Digital Temperature Display screen
  const screenX = x + 10;
  const screenY = y + 12;
  const screenW = m.w - 20;
  const screenH = 26;
  ctx.fillStyle = "#061b2e";
  ctx.beginPath();
  ctx.roundRect(screenX, screenY, screenW, screenH, 5);
  ctx.fill();
  ctx.strokeStyle = "rgba(110, 224, 255, 0.65)";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  const tempText = active ? "+18.5°C" : levels[currentLevel].temp;
  ctx.fillStyle = active ? "#72ffba" : "#7ee3ff";
  ctx.font = "bold 12px 'Segoe UI', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(tempText, m.x, screenY + screenH / 2);

  // Four colour slots: Red, Blue, Yellow, Green indicators
  const slotStartX = x + 13;
  const slotY = y + 48;
  const slotGap = 15;
  pyrometerMachine.slots.forEach((slot, idx) => {
    const sx = slotStartX + idx * slotGap;

    // Recessed slot housing
    ctx.fillStyle = "#0a2238";
    ctx.beginPath();
    ctx.roundRect(sx - 5, slotY - 5, 10, 14, 3);
    ctx.fill();

    // Glowing indicator crystal
    const inserted = slot.insertedColor;
    const isLit = active || inserted !== null;
    const displayColor = inserted ? filamentColors[inserted] : "#163854";
    ctx.save();
    ctx.shadowColor = inserted ? displayColor : slot.color;
    ctx.shadowBlur = isLit ? (pyrometerMachine.puzzleSolved ? 18 * pulse : 12 * pulse) : 2;
    ctx.fillStyle = displayColor;
    ctx.globalAlpha = isLit ? 0.9 + 0.1 * pulse : 0.45;
    ctx.beginPath();
    ctx.arc(sx, slotY + 2, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Control button to activate the machine
  const btnX = m.x - 18;
  const btnY = y + 70;
  const btnW = 36;
  const btnH = 16;
  ctx.fillStyle = active ? "#22d3ee" : "#1d5b80";
  ctx.beginPath();
  ctx.roundRect(btnX, btnY, btnW, btnH, 5);
  ctx.fill();
  ctx.strokeStyle = "#d4f4ff";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 9px 'Segoe UI', sans-serif";
  ctx.fillText(active ? "ON" : "ACTIVATE", m.x, btnY + btnH / 2 + 0.5);

  // Interaction prompt when player is nearby
  if (isPlayerNearMachine()) {
    ctx.fillStyle = "rgba(6, 26, 46, 0.85)";
    ctx.beginPath();
    ctx.roundRect(m.x - 72, y - 48, 144, 22, 6);
    ctx.fill();
    ctx.strokeStyle = "rgba(126, 227, 255, 0.7)";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = "#e8f8ff";
    ctx.font = "600 11px 'Segoe UI', sans-serif";
    ctx.fillText("Press [E] to Activate", m.x, y - 37);
  }

  ctx.restore();
}

function drawMachineMessage(dt) {
  if (pyrometerMachine.messageTimer <= 0) return;
  pyrometerMachine.messageTimer = Math.max(0, pyrometerMachine.messageTimer - dt);

  const alpha = Math.min(1, pyrometerMachine.messageTimer * 1.5);
  ctx.save();
  ctx.globalAlpha = alpha;
  const boxW = Math.min(380, width * 0.86);
  const boxH = 40;
  const boxX = (width - boxW) / 2;
  const boxY = height * 0.16;

  ctx.fillStyle = "rgba(8, 32, 56, 0.85)";
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 10);
  ctx.fill();
  ctx.strokeStyle = "rgba(114, 245, 255, 0.8)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = "#e8f8ff";
  ctx.font = "600 14px 'Segoe UI', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(pyrometerMachine.message, width / 2, boxY + boxH / 2);
  ctx.restore();
}

function getBridgeY(x) {
  const leftPlat = getLeftPlatform();
  const rightPlat = getRightPlatform();
  const startX = leftPlat.x + leftPlat.w;
  const endX = rightPlat.x;
  if (x < startX || x > endX) return null;
  const t = (x - startX) / (endX - startX);
  const y0 = leftPlat.y;
  const y2 = rightPlat.y;
  const y1 = Math.min(y0, y2) - 24;
  return (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * y1 + t * t * y2;
}

function getSurfaceY(x) {
  const leftPlat = getLeftPlatform();
  const rightPlat = getRightPlatform();
  if (x >= leftPlat.x - 10 && x <= leftPlat.x + leftPlat.w + 10) {
    return leftPlat.y;
  }
  if (x >= rightPlat.x - 10 && x <= rightPlat.x + rightPlat.w + 10) {
    return rightPlat.y;
  }
  const bridgeY = getBridgeY(x);
  if (bridgeY !== null) {
    return bridgeY;
  }
  return null;
}

function updatePlayer(dt) {
  const prevY = player.y;
  let moveDir = 0;
  if (keys.left) moveDir -= 1;
  if (keys.right) moveDir += 1;

  // Smooth horizontal acceleration and friction
  if (moveDir !== 0) {
    player.vx += moveDir * player.accel * dt;
    player.vx = Math.max(-player.maxSpeed, Math.min(player.maxSpeed, player.vx));
    player.facing = moveDir;
  } else {
    if (player.vx > 0) {
      player.vx = Math.max(0, player.vx - player.friction * dt);
    } else if (player.vx < 0) {
      player.vx = Math.min(0, player.vx + player.friction * dt);
    }
  }

  player.x += player.vx * dt;
  player.isMoving = Math.abs(player.vx) > 8 && player.onGround;

  if (player.isMoving) {
    player.walkTime += dt * (7 + (Math.abs(player.vx) / player.maxSpeed) * 4);
  } else if (player.onGround) {
    player.walkTime = 0;
  }

  // Keep player strictly inside the game screen horizontally
  const margin = 24;
  if (player.x < margin) {
    player.x = margin;
    player.vx = Math.max(0, player.vx);
  } else if (player.x > width - margin) {
    player.x = width - margin;
    player.vx = Math.min(0, player.vx);
  }

  // Jumping with SPACE (only when standing on ground/platform)
  if (keys.jump && player.onGround) {
    player.vy = player.jumpForce;
    player.onGround = false;
  }

  // Apply gravity
  player.vy += player.gravity * dt;
  player.y += player.vy * dt;

  // Solid collision with ice platforms and crystal arch bridge
  const groundY = height * 0.84;
  const platY = getSurfaceY(player.x);
  let landed = false;

  if (platY !== null && player.vy >= 0 && prevY <= platY + 12 && player.y >= platY) {
    player.y = platY;
    player.vy = 0;
    landed = true;
  } else if (platY !== null && player.onGround && Math.abs(player.y - platY) <= 18) {
    // Smoothly hug the curved bridge while walking across
    player.y = platY;
    player.vy = 0;
    landed = true;
  } else if (player.y >= groundY) {
    // Solid lower snow ground collision
    player.y = groundY;
    player.vy = 0;
    landed = true;
  }

  player.onGround = landed;
}

function drawPlayer() {
  const bob = player.isMoving
    ? Math.abs(Math.sin(player.walkTime)) * -4
    : Math.sin(time * 2.6) * -1.8;
  const legSwing = player.isMoving ? Math.sin(player.walkTime) * 8 : 0;
  const armSwing = player.isMoving ? Math.sin(player.walkTime) * -0.45 : Math.sin(time * 2.2) * 0.05;
  const scarfWave = Math.sin(time * (player.isMoving ? 10 : 4)) * (player.isMoving ? 6 : 3);

  ctx.save();
  ctx.translate(player.x, player.y + bob);

  // Soft contact shadow on the ice platform
  ctx.fillStyle = "rgba(8, 36, 62, 0.35)";
  ctx.beginPath();
  ctx.ellipse(0, -bob, 16, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Flip horizontally to face left or right
  ctx.scale(player.facing, 1);

  // Fluttering scarf tail behind the explorer
  ctx.strokeStyle = "#f7b538";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-4, -36);
  ctx.quadraticCurveTo(-16, -34 + scarfWave * 0.5, -26, -26 + scarfWave);
  ctx.stroke();

  // Winter expedition backpack
  ctx.fillStyle = "#31495e";
  ctx.beginPath();
  ctx.roundRect(-17, -40, 11, 22, 4);
  ctx.fill();
  ctx.fillStyle = "#6ce0ff";
  ctx.fillRect(-15, -36, 4, 8); // glowing mini thermal cell

  // Back leg & boot
  ctx.strokeStyle = "#1b3146";
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-4, -18);
  ctx.lineTo(-4 - legSwing, -4);
  ctx.stroke();
  ctx.fillStyle = "#4b2e24";
  ctx.beginPath();
  ctx.roundRect(-8 - legSwing, -6, 11, 6, 3);
  ctx.fill();

  // Front leg & boot
  ctx.strokeStyle = "#264660";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(4, -18);
  ctx.lineTo(4 + legSwing, -4);
  ctx.stroke();
  ctx.fillStyle = "#5c392b";
  ctx.beginPath();
  ctx.roundRect(0 + legSwing, -6, 11, 6, 3);
  ctx.fill();

  // Warm crimson winter parka body
  const parkaGrad = ctx.createLinearGradient(-12, -40, 12, -14);
  parkaGrad.addColorStop(0, "#e64848");
  parkaGrad.addColorStop(1, "#a8242c");
  ctx.fillStyle = parkaGrad;
  ctx.beginPath();
  ctx.roundRect(-11, -39, 22, 25, 8);
  ctx.fill();

  // White fur trim at bottom hem of parka
  ctx.fillStyle = "#eef7fc";
  ctx.beginPath();
  ctx.roundRect(-12, -18, 24, 5, 3);
  ctx.fill();

  // Parka center zipper
  ctx.strokeStyle = "#f7d4d4";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(2, -37);
  ctx.lineTo(2, -16);
  ctx.stroke();

  // Scarf collar
  ctx.fillStyle = "#f7b538";
  ctx.beginPath();
  ctx.roundRect(-10, -41, 20, 7, 4);
  ctx.fill();

  // Head & rosy cheek
  ctx.fillStyle = "#ffdac1";
  ctx.beginPath();
  ctx.arc(1, -50, 11, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(244, 130, 130, 0.45)";
  ctx.beginPath();
  ctx.ellipse(5, -47, 3, 2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eye (with occasional gentle blink)
  const isBlinking = Math.sin(time * 0.9) > 0.97;
  ctx.fillStyle = "#172636";
  if (isBlinking) {
    ctx.fillRect(3, -50, 4, 1.5);
  } else {
    ctx.beginPath();
    ctx.arc(5, -50, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Winter knit hat / hood with white fur cuff
  ctx.fillStyle = "#c93038";
  ctx.beginPath();
  ctx.arc(0, -52, 11.5, Math.PI, Math.PI * 2);
  ctx.fill();

  // Hat pom-pom
  ctx.fillStyle = "#f5fbff";
  ctx.beginPath();
  ctx.arc(-8, -61, 4, 0, Math.PI * 2);
  ctx.fill();

  // Fur trim rim
  ctx.fillStyle = "#f2f9fd";
  ctx.beginPath();
  ctx.roundRect(-11, -56, 23, 5, 3);
  ctx.fill();

  // Glowing expedition goggles on the hat
  ctx.fillStyle = "#223447";
  ctx.beginPath();
  ctx.roundRect(-3, -60, 13, 6, 3);
  ctx.fill();
  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.roundRect(-1, -59, 4.5, 4, 2);
  ctx.roundRect(5, -59, 4.5, 4, 2);
  ctx.fill();

  // Front arm holding the glacier pyrometer scanner
  ctx.save();
  ctx.translate(4, -33);
  ctx.rotate(armSwing);

  ctx.strokeStyle = "#d93b3f";
  ctx.lineWidth = 6.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(10, 8);
  ctx.stroke();

  // Warm mitten
  ctx.fillStyle = "#3a4f63";
  ctx.beginPath();
  ctx.arc(11, 9, 4, 0, Math.PI * 2);
  ctx.fill();

  // Handheld Glacier Pyrometer device
  ctx.fillStyle = "#d4eef8";
  ctx.beginPath();
  ctx.roundRect(12, 4, 9, 6, 2);
  ctx.fill();
  ctx.fillStyle = "#5ee7ff";
  ctx.beginPath();
  ctx.arc(21, 7, 2.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  ctx.restore();
}

function animate() {
  const dt = 0.016;
  time += dt;

  if (!isPaused) {
    updatePlayer(dt);
    updateIceCore(dt);
  }

  drawSky();
  drawStars();
  drawAurora();
  drawGlaciers();
  drawDriftingFog();
  drawFrozenLake();
  drawIceCaves();
  drawIceCore();
  drawFrozenPlatformsAndBridge();
  drawPyrometerMachine();
  drawTargetComboDisplay();
  drawLevel2Elements(isPaused ? 0 : dt);
  drawLevel3Elements(isPaused ? 0 : dt);
  drawLevel4Elements(isPaused ? 0 : dt);
  drawLevel5Elements(isPaused ? 0 : dt);
  drawFilaments();
  drawPlayer();
  drawSnowBanks();
  drawIceSparkles();
  drawWindAndIceParticles();
  updateAndDrawSnow();
  drawMachineMessage(dt);
  drawSelectedFilamentBadge();
  drawTemperatureMeter();
  drawPlayerHealthBar(dt);
  drawBeginnerInstructions();
  drawLevelCompletedOverlay();
  drawGameOverOverlay();
  drawPauseOverlay();

  requestAnimationFrame(animate);
}

// Menu & Screen Navigation
const screens = {
  mainMenu: document.getElementById("mainMenu"),
  levelScreen: document.getElementById("levelScreen"),
  instructionsScreen: document.getElementById("instructionsScreen"),
  settingsScreen: document.getElementById("settingsScreen"),
  gameScreen: document.getElementById("gameScreen"),
};

function showScreen(screenId) {
  Object.values(screens).forEach((el) => el.classList.add("hidden"));
  if (screens[screenId]) {
    screens[screenId].classList.remove("hidden");
  }
}

function startGame(levelNumber) {
  if (levelNumber && levels[levelNumber]) {
    currentLevel = levelNumber;
  }
  const info = levels[currentLevel];
  document.getElementById("hudLevel").textContent = `${currentLevel} — ${info.name}`;
  document.getElementById("hudTemp").textContent = info.temp;
  document.getElementById("hudScore").textContent = "0";
  document.getElementById("gameStatusText").textContent =
    `Scanning ${info.name} with the glacier pyrometer...`;
  showScreen("gameScreen");
}

function setupMenu() {
  document.getElementById("startBtn").addEventListener("click", () => {
    startGame(currentLevel);
  });

  document.getElementById("levelsBtn").addEventListener("click", () => {
    showScreen("levelScreen");
  });

  document.getElementById("instructionsBtn").addEventListener("click", () => {
    showScreen("instructionsScreen");
  });

  document.getElementById("settingsBtn").addEventListener("click", () => {
    showScreen("settingsScreen");
  });

  document.getElementById("pauseBtn").addEventListener("click", () => {
    if (!levelCompleted && !iceCore.isGameOver) {
      isPaused = !isPaused;
    }
  });

  // Back buttons
  document.querySelectorAll("[data-back]").forEach((btn) => {
    btn.addEventListener("click", () => {
      showScreen(btn.getAttribute("data-back"));
    });
  });

  // Level cards
  document.querySelectorAll(".level-card").forEach((card) => {
    card.addEventListener("click", () => {
      const level = Number(card.getAttribute("data-level"));
      if (level > unlockedLevel) {
        pyrometerMachine.message = `Complete Level ${level - 1} to unlock Level ${level}!`;
        pyrometerMachine.messageTimer = 3.0;
        return;
      }
      resetGame();
      startGame(level);
    });
  });

  // Settings controls
  document.getElementById("toggleSnow").addEventListener("change", (e) => {
    settings.showSnow = e.target.checked;
  });

  document.getElementById("toggleAurora").addEventListener("change", (e) => {
    settings.showAurora = e.target.checked;
  });

  document.getElementById("toggleSound").addEventListener("change", (e) => {
    settings.soundEnabled = e.target.checked;
  });

  document.getElementById("snowDensity").addEventListener("input", (e) => {
    settings.snowDensity = Number(e.target.value);
    createSnowflakes();
  });

  // Mouse click to select a filament color, insert into a machine slot, adjust temp, or restart
  canvas.addEventListener("click", (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    // Resume button on Pause
    if (isPaused) {
      const pb = getResumeButtonBounds();
      if (mx >= pb.x && mx <= pb.x + pb.w && my >= pb.y && my <= pb.y + pb.h) {
        isPaused = false;
      }
      return;
    }

    // Next Level button on Level Completed
    if (levelCompleted && currentLevel < 4) {
      const nb = getNextLevelButtonBounds();
      if (mx >= nb.x && mx <= nb.x + nb.w && my >= nb.y && my <= nb.y + nb.h) {
        const nextLvl = currentLevel + 1;
        resetGame();
        startGame(nextLvl);
      }
      return;
    }

    // Restart button on Game Over
    if (iceCore.isGameOver) {
      const rb = getRestartButtonBounds();
      if (mx >= rb.x && mx <= rb.x + rb.w && my >= rb.y && my <= rb.y + rb.h) {
        resetGame();
      }
      return;
    }

    // Check if user clicked the Temperature Meter - or + buttons
    const tb = getTempMeterBounds();
    const minusBtn = { x: tb.x + 14, y: tb.y + 68, w: 34, h: 20 };
    const plusBtn = { x: tb.x + tb.w - 48, y: tb.y + 68, w: 34, h: 20 };
    if (
      mx >= minusBtn.x &&
      mx <= minusBtn.x + minusBtn.w &&
      my >= minusBtn.y &&
      my <= minusBtn.y + minusBtn.h
    ) {
      adjustTemperature(-tempSystem.step);
      return;
    }
    if (
      mx >= plusBtn.x &&
      mx <= plusBtn.x + plusBtn.w &&
      my >= plusBtn.y &&
      my <= plusBtn.y + plusBtn.h
    ) {
      adjustTemperature(tempSystem.step);
      return;
    }

    // Check if user clicked one of the 4 filaments
    const filaments = getFilamentPositions();
    for (const f of filaments) {
      const dist = Math.hypot(mx - f.x, my - f.y);
      if (dist <= f.r + 8) {
        pyrometerMachine.selectedFilament = f.name;
        pyrometerMachine.message = `Selected ${f.name.toUpperCase()} filament! Click the machine to insert.`;
        pyrometerMachine.messageTimer = 3.0;
        return;
      }
    }

    if (currentLevel === 5) {
      const m4 = getMachine4Position();
      const m4x = m4.x - m4.w / 2;
      const m4y = m4.y - m4.h;
      if (mx >= m4x && mx <= m4x + m4.w && my >= m4y && my <= m4.y) {
        if (pyrometerMachine.selectedFilament) {
          const nextIdx = pyrometerMachine4.slots.findIndex((s) => s.insertedColor === null);
          if (nextIdx !== -1) {
            pyrometerMachine4.slots[nextIdx].insertedColor = pyrometerMachine.selectedFilament;
            pyrometerMachine.message = `Machine 4: Inserted ${pyrometerMachine.selectedFilament.toUpperCase()}!`;
            pyrometerMachine.messageTimer = 2.0;
            if (pyrometerMachine4.slots.every((s) => s.insertedColor !== null)) {
              checkPuzzle4Match();
            }
          }
        } else {
          checkPuzzle4Match();
        }
        return;
      }
    }

    // Check if user clicked Machine 2 or Machine 3 in Level 2 / Level 3
    if (currentLevel === 2 || currentLevel === 3) {
      const m2 = getMachine2Position();
      const m2x = m2.x - m2.w / 2;
      const m2y = m2.y - m2.h;
      if (mx >= m2x && mx <= m2x + m2.w && my >= m2y && my <= m2.y) {
        if (pyrometerMachine.selectedFilament) {
          const nextIdx = pyrometerMachine2.slots.findIndex((s) => s.insertedColor === null);
          if (nextIdx !== -1) {
            pyrometerMachine2.slots[nextIdx].insertedColor = pyrometerMachine.selectedFilament;
            pyrometerMachine.message = `Machine 2: Inserted ${pyrometerMachine.selectedFilament.toUpperCase()}!`;
            pyrometerMachine.messageTimer = 2.0;
            if (pyrometerMachine2.slots.every((s) => s.insertedColor !== null)) {
              checkPuzzle2Match();
            }
          }
        } else {
          checkPuzzle2Match();
        }
        return;
      }
    }

    if (currentLevel === 3) {
      const m3 = getMachine3Position();
      const m3x = m3.x - m3.w / 2;
      const m3y = m3.y - m3.h;
      if (mx >= m3x && mx <= m3x + m3.w && my >= m3y && my <= m3.y) {
        if (pyrometerMachine.selectedFilament) {
          const nextIdx = pyrometerMachine3.slots.findIndex((s) => s.insertedColor === null);
          if (nextIdx !== -1) {
            pyrometerMachine3.slots[nextIdx].insertedColor = pyrometerMachine.selectedFilament;
            pyrometerMachine.message = `Machine 3: Inserted ${pyrometerMachine.selectedFilament.toUpperCase()}!`;
            pyrometerMachine.messageTimer = 2.0;
            if (pyrometerMachine3.slots.every((s) => s.insertedColor !== null)) {
              checkPuzzle3Match();
            }
          }
        } else {
          checkPuzzle3Match();
        }
        return;
      }
    }

    // Check if user clicked the machine to insert the selected filament into a slot or check match
    const m = getMachinePosition();
    const mxStart = m.x - m.w / 2;
    const myStart = m.y - m.h;
    if (
      mx >= mxStart &&
      mx <= mxStart + m.w &&
      my >= myStart &&
      my <= m.y
    ) {
      // Check if user clicked one of the 4 specific slots
      const slotStartX = mxStart + 13;
      const slotY = myStart + 48;
      const slotGap = 15;
      let clickedSlotIdx = -1;
      for (let i = 0; i < 4; i++) {
        const sx = slotStartX + i * slotGap;
        if (Math.abs(mx - sx) <= 8 && Math.abs(my - slotY) <= 12) {
          clickedSlotIdx = i;
          break;
        }
      }

      if (pyrometerMachine.selectedFilament) {
        const targetIdx =
          clickedSlotIdx !== -1
            ? clickedSlotIdx
            : pyrometerMachine.slots.findIndex((s) => s.insertedColor === null);
        if (targetIdx !== -1) {
          pyrometerMachine.slots[targetIdx].insertedColor = pyrometerMachine.selectedFilament;
          pyrometerMachine.message = `Inserted ${pyrometerMachine.selectedFilament.toUpperCase()} into Slot ${targetIdx + 1}!`;
          pyrometerMachine.messageTimer = 2.0;

          if (pyrometerMachine.slots.every((s) => s.insertedColor !== null)) {
            checkPuzzleMatch();
          }
        }
      } else {
        checkPuzzleMatch();
      }
    }
  });

  // Keyboard controls for walking left/right, jumping, R to reset, and Escape to return to menu
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      showScreen("mainMenu");
    } else if (e.key === "r" || e.key === "R") {
      resetPuzzleSlots();
    } else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
      keys.left = true;
    } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
      keys.right = true;
    } else if (e.code === "Space" || e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
      keys.jump = true;
      e.preventDefault();
    } else if (e.key === "e" || e.key === "E") {
      activatePyrometerMachine();
    } else if (e.key === "=" || e.key === "+") {
      adjustTemperature(tempSystem.step);
    } else if (e.key === "-" || e.key === "_") {
      adjustTemperature(-tempSystem.step);
    }
  });

  document.addEventListener("keyup", (e) => {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
      keys.left = false;
    } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
      keys.right = false;
    } else if (e.code === "Space" || e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
      keys.jump = false;
    }
  });
}

window.addEventListener("resize", resizeCanvas);
loadProgress();
resizeCanvas();
setupMenu();
updateLevelCardsUI();
animate();
