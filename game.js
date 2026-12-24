const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

let width = 0;
let height = 0;
let snowflakes = [];
let stars = [];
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
  1: { name: "Frost Ridge", temp: "-12.0°C" },
  2: { name: "Crystal Crevasse", temp: "-28.0°C" },
  3: { name: "Aurora Summit", temp: "-45.0°C" },
};

let currentLevel = 1;

function resizeCanvas() {
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = width;
  canvas.height = height;
  createAtmosphere();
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

function updateAndDrawSnow() {
  if (!settings.showSnow) return;

  for (const flake of snowflakes) {
    flake.y += flake.speedY;
    flake.x += flake.speedX + Math.sin(time * 0.8 + flake.y * 0.01) * 0.25;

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

function animate() {
  time += 0.016;

  drawSky();
  drawStars();
  drawAurora();
  drawGlaciers();
  drawFrozenLake();
  drawSnowBanks();
  updateAndDrawSnow();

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

  // Escape key returns to Main Menu
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      showScreen("mainMenu");
    }
  });
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();
setupMenu();
animate();
