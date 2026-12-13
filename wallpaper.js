"use strict";

(() => {
  const settings = {
    characterSize: 8,
    figureSize: 100,
    smokeDensity: 100,
    smokeSpeed: 100,
    smokeBrightness: 100,
    frameRate: 24,
    inkColor: "#e5d9c7",
    smokeColor: "#b58670",
    backgroundColor: "#090a0d"
  };
  const limits = {
    characterSize: [6, 14], figureSize: [70, 120], smokeDensity: [0, 200],
    smokeSpeed: [0, 200], smokeBrightness: [0, 200], frameRate: [5, 60]
  };
  const canvases = ["background", "smoke", "figure"].map(id => document.getElementById(id));
  const [background, smoke, figure] = canvases.map(canvas => canvas.getContext("2d"));
  const error = document.getElementById("error");
  const source = new Image();
  const sample = document.createElement("canvas");
  const sampleContext = sample.getContext("2d", { willReadFrequently: true });
  let width = 0, height = 0, cellWidth = 0, cellHeight = 0, scene = null;
  let lastFrame = 0, time = 0, animation = 0, loaded = false;
  const ink = " .,:;irsXA253hMHGS#9B&@";
  const wisps = ".,:;~^/+=\\";

  function hash(n) {
    const x = Math.sin(n * 127.1 + 41.7) * 43758.5453;
    return x - Math.floor(x);
  }

  function setupContext(ctx) {
    ctx.font = `${settings.characterSize}px Consolas, "Courier New", monospace`;
    ctx.textBaseline = "top";
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    for (const canvas of canvases) {
      canvas.width = width;
      canvas.height = height;
    }
    cellHeight = settings.characterSize;
    setupContext(figure);
    cellWidth = figure.measureText("M").width;
    const size = Math.min(height * 1.05, width * 0.79) * settings.figureSize / 100;
    scene = { x: (width - size) / 2, y: (height - size) / 2, size };
    drawBackground();
    if (loaded) drawFigure();
    drawSmoke();
  }

  function drawBackground() {
    background.fillStyle = settings.backgroundColor;
    background.fillRect(0, 0, width, height);
    setupContext(background);
    background.fillStyle = settings.inkColor;
    background.globalAlpha = 0.10;
    const cx = scene.x + scene.size * 0.50;
    const cy = scene.y + scene.size * 0.46;
    const radius = scene.size * 0.40;
    const startX = Math.floor((cx - radius) / cellWidth);
    const endX = Math.ceil((cx + radius) / cellWidth);
    const startY = Math.floor((cy - radius) / cellHeight);
    const endY = Math.ceil((cy + radius) / cellHeight);
    for (let row = startY; row <= endY; row++) {
      for (let col = startX; col <= endX; col++) {
        const x = col * cellWidth, y = row * cellHeight;
        const d = Math.hypot(x - cx, y - cy) / radius;
        if (d < 1 && hash(col * 13.1 + row * 73.7) < 0.18 * (1 - d * 0.65)) {
          background.fillText(".", x, y);
        }
      }
    }
    background.globalAlpha = 1;
  }

  function drawFigure() {
    figure.clearRect(0, 0, width, height);
    setupContext(figure);
    figure.fillStyle = settings.inkColor;
    const cols = Math.ceil(scene.size / cellWidth);
    const rows = Math.ceil(scene.size / cellHeight);
    sample.width = cols;
    sample.height = rows;
    sampleContext.drawImage(source, 0, 0, cols, rows);
    const pixels = sampleContext.getImageData(0, 0, cols, rows).data;
    const x0 = Math.round(scene.x / cellWidth) * cellWidth;
    const y0 = Math.round(scene.y / cellHeight) * cellHeight;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const i = (row * cols + col) * 4;
        const darkness = 1 - (pixels[i] * 0.2126 + pixels[i + 1] * 0.7152 + pixels[i + 2] * 0.0722) / 255;
        if (darkness > 0.08) {
          const index = Math.min(ink.length - 1, Math.floor(darkness * (ink.length - 1)));
          figure.fillText(ink[index], x0 + col * cellWidth, y0 + row * cellHeight);
        }
      }
    }
  }

  function drawSmoke() {
    smoke.clearRect(0, 0, width, height);
    if (!scene || settings.smokeDensity === 0 || settings.smokeBrightness === 0) return;
    setupContext(smoke);
    smoke.fillStyle = settings.smokeColor;
    const count = Math.round(1600 * settings.smokeDensity / 100);
    for (let i = 0; i < count; i++) {
      const back = i % 2 === 0;
      const seed = i + 1;
      const t = (hash(seed * 1.23) + time * (0.025 + hash(seed * 2.4) * 0.018)) % 1;
      const strandId = Math.floor(hash(seed * 3.9) * 9);
      const strand = (strandId - 4) / 8;
      const wave = Math.sin(t * 10 + strandId * 1.3 - time * 0.5) * t;
      const scatter = (hash(seed * 5.6) - 0.5) * 0.014;
      let x, y;
      if (back) {
        x = 0.60 + t * 0.67;
        y = 0.30 - 0.11 * t + strand * (0.025 + 0.20 * t) + wave * 0.025 + scatter;
      } else {
        x = 0.33 - t * 0.66;
        y = 0.52 + 0.31 * t - 0.16 * t * t + strand * (0.02 + 0.15 * t) + wave * 0.018 + scatter;
      }
      const px = Math.round((scene.x + x * scene.size) / cellWidth) * cellWidth;
      const py = Math.round((scene.y + y * scene.size) / cellHeight) * cellHeight;
      if (px < 0 || py < 0 || px >= width || py >= height) continue;
      const fade = Math.sin(Math.PI * t) * (0.35 + hash(seed * 7.3) * 0.65);
      smoke.globalAlpha = Math.min(1, fade * 0.8 * settings.smokeBrightness / 100);
      smoke.fillText(wisps[Math.floor(hash(seed * 8.2) * wisps.length)], px, py);
    }
    smoke.globalAlpha = 1;
  }

  function tick(now) {
    if (!lastFrame) lastFrame = now;
    const elapsed = now - lastFrame;
    if (elapsed >= 1000 / settings.frameRate) {
      time += Math.min(elapsed, 100) / 1000 * settings.smokeSpeed / 100;
      lastFrame = now;
      drawSmoke();
    }
    animation = requestAnimationFrame(tick);
  }

  function start() {
    if (!animation && !document.hidden && loaded &&
        settings.smokeDensity > 0 && settings.smokeBrightness > 0 && settings.smokeSpeed > 0) {
      lastFrame = 0;
      animation = requestAnimationFrame(tick);
    }
  }

  window.livelyPropertyListener = (name, value) => {
    if (!(name in settings)) return;
    if (name in limits) {
      const number = Number(value);
      if (!Number.isFinite(number)) return;
      settings[name] = Math.max(limits[name][0], Math.min(limits[name][1], number));
    } else {
      if (typeof value !== "string" || !/^#[0-9a-f]{6}$/i.test(value)) return;
      settings[name] = value;
    }
    if (name === "characterSize" || name === "figureSize") resize();
    else if (name === "inkColor" || name === "backgroundColor") {
      drawBackground();
      if (loaded && name === "inkColor") drawFigure();
    } else drawSmoke();
    if (settings.smokeDensity === 0 || settings.smokeBrightness === 0 || settings.smokeSpeed === 0) {
      cancelAnimationFrame(animation);
      animation = 0;
    } else start();
  };

  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      cancelAnimationFrame(animation);
      animation = 0;
    } else start();
  });
  source.onload = () => {
    loaded = true;
    drawFigure();
    start();
  };
  source.onerror = () => {
    error.textContent = "Could not load the samurai artwork.";
    console.error("Could not load the embedded samurai artwork.");
  };
  resize();
  source.src = SAMURAI_IMAGE;
})();
