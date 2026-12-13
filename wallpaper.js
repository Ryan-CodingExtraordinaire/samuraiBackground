"use strict";

(() => {
  const settings = {
    characterSize: 7,
    figureSize: 100,
    smokeDensity: 100,
    smokeSpeed: 100,
    smokeBrightness: 100,
    shadingDepth: 70,
    frameRate: 15,
    inkColor: "#16161a",
    smokeColor: "#222227",
    backgroundColor: "#e5e3df"
  };
  const limits = {
    characterSize: [6, 14], figureSize: [70, 120], smokeDensity: [0, 200],
    smokeSpeed: [0, 200], smokeBrightness: [0, 200], shadingDepth: [0, 100],
    frameRate: [5, 60]
  };
  const canvases = ["background", "smoke", "figure"].map(id => document.getElementById(id));
  const [background, smoke, figure] = canvases.map(canvas => canvas.getContext("2d"));
  const error = document.getElementById("error");
  const source = new Image();
  const sample = document.createElement("canvas");
  const sampleContext = sample.getContext("2d", { willReadFrequently: true });
  const mask = document.createElement("canvas");
  const maskContext = mask.getContext("2d", { willReadFrequently: true });
  const puff = document.createElement("canvas");
  puff.width = puff.height = 128;
  const puffContext = puff.getContext("2d");
  const gradient = puffContext.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "rgba(0,0,0,0.9)");
  gradient.addColorStop(0.45, "rgba(0,0,0,0.55)");
  gradient.addColorStop(1, "rgba(0,0,0,0)");
  puffContext.fillStyle = gradient;
  puffContext.fillRect(0, 0, 128, 128);
  let width = 0, height = 0, cellWidth = 0, cellHeight = 0, scene = null;
  let gridCols = 0, gridRows = 0, grain = null;
  let lastFrame = 0, time = 0, animation = 0, loaded = false;
  const ink = " .,:;irsXA253hMHGS#9B&@";
  const smokeGlyphs = ".,:;irsxXA253hMH#@";

  function hash(n) {
    const x = Math.sin(n * 127.1 + 41.7) * 43758.5453;
    return x - Math.floor(x);
  }

  function setupContext(ctx) {
    ctx.font = `bold ${settings.characterSize}px Consolas, "Courier New", monospace`;
    ctx.textBaseline = "top";
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    for (const canvas of canvases) {
      canvas.width = width;
      canvas.height = height;
    }
    cellHeight = settings.characterSize * 0.8;
    setupContext(figure);
    cellWidth = figure.measureText("M").width * 0.85;
    gridCols = Math.ceil(width / cellWidth);
    gridRows = Math.ceil(height / cellHeight);
    mask.width = gridCols;
    mask.height = gridRows;
    grain = new Uint8Array(gridCols * gridRows);
    for (let i = 0; i < grain.length; i++) grain[i] = Math.floor(hash(i * 1.17) * 256);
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
    background.globalAlpha = 0.38;
    const texture = "------_---:--.--";
    for (let row = 0; row < gridRows; row++) {
      let line = "";
      for (let col = 0; col < gridCols; col++) {
        line += texture[grain[row * gridCols + col] % texture.length];
      }
      background.fillText(line, 0, row * cellHeight, gridCols * cellWidth);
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
    sampleContext.translate(cols, 0);
    sampleContext.scale(-1, 1);
    sampleContext.drawImage(source, 0, 0, cols, rows);
    // Remove the original low blade before drawing the raised one on the ASCII grid.
    sampleContext.fillStyle = "#fff";
    sampleContext.beginPath();
    sampleContext.moveTo(0, rows * 0.64);
    sampleContext.lineTo(cols * 0.32, rows * 0.512);
    sampleContext.lineTo(cols * 0.32, rows * 0.55);
    sampleContext.lineTo(0, rows * 0.70);
    sampleContext.closePath();
    sampleContext.fill();
    sampleContext.setTransform(1, 0, 0, 1, 0, 0);
    const pixels = sampleContext.getImageData(0, 0, cols, rows).data;
    const darknessAt = (col, row) => {
      if (col < 0 || row < 0 || col >= cols || row >= rows) return 0;
      const i = (row * cols + col) * 4;
      return 1 - (pixels[i] * 0.2126 + pixels[i + 1] * 0.7152 + pixels[i + 2] * 0.0722) / 255;
    };
    const x0 = Math.round(scene.x / cellWidth) * cellWidth;
    const y0 = Math.round(scene.y / cellHeight) * cellHeight;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const x = col / cols, y = row / rows;
        const along = ((x - 0.65) * 0.27 + (y - 0.51) * -0.36) / (0.27 ** 2 + 0.36 ** 2);
        const distance = Math.abs((x - 0.65) * -0.36 - (y - 0.51) * 0.27) / 0.45;
        const blade = along >= 0 && along <= 1 && distance < 0.002 + 0.004 * (1 - along);
        const darkness = blade ? 0.95 : darknessAt(col, row);
        if (darkness > 0.08) {
          const light = 0.68 + 0.16 * Math.cos(x * 9 + y * 3) + 0.10 * Math.cos(y * 14 - x * 4);
          const edge = Math.max(0, darkness - darknessAt(col - 1, row - 1));
          const shade = Math.min(1, Math.max(0.3, light + edge * 0.22));
          figure.globalAlpha = 1 - settings.shadingDepth / 100 * (1 - shade);
          const index = Math.min(ink.length - 1, Math.floor(darkness * (ink.length - 1)));
          figure.fillText(darkness > 0.65 ? "@" : ink[index], x0 + col * cellWidth, y0 + row * cellHeight);
        }
      }
    }
    figure.globalAlpha = 1;
  }

  function drawSmoke() {
    smoke.clearRect(0, 0, width, height);
    if (!scene || settings.smokeDensity === 0 || settings.smokeBrightness === 0) return;
    maskContext.clearRect(0, 0, gridCols, gridRows);
    const addPuff = (x, y, radius, strength) => {
      const rx = scene.size * radius / cellWidth;
      const ry = scene.size * radius / cellHeight;
      const px = (scene.x + x * scene.size) / cellWidth;
      const py = (scene.y + y * scene.size) / cellHeight;
      maskContext.globalAlpha = strength;
      maskContext.drawImage(puff, px - rx, py - ry, rx * 2, ry * 2);
    };
    for (let i = 0; i < 36; i++) {
      const t = (i / 36 + time * 0.018) % 1;
      const angle = -1.05 + t * 3.8;
      const wave = Math.sin(t * 17 - time * 0.8);
      const radius = 0.13 + 0.035 * Math.sin(i * 2.3 + time * 0.4);
      addPuff(0.48 + Math.cos(angle) * (0.54 + wave * 0.03),
        0.40 + Math.sin(angle) * (0.52 + wave * 0.025), radius, 0.50 * Math.sin(Math.PI * t));
    }
    for (let i = 0; i < 22; i++) {
      const t = (i / 22 + time * 0.024) % 1;
      const wave = Math.sin(t * 13 - time * 0.7);
      addPuff(0.40 - 0.48 * t + wave * 0.045 * t,
        0.30 - 0.40 * t + wave * 0.025, 0.08 + 0.13 * t, 0.7 * Math.sin(Math.PI * t));
    }
    for (let strand = 0; strand < 4; strand++) {
      for (let i = 0; i < 24; i++) {
        const t = (i / 24 + time * 0.018) % 1;
        const angle = -1.05 + t * 3.8;
        const wave = Math.sin(t * 23 - time * 1.1 + strand * 1.8);
        const r = 0.45 + strand * 0.045 + wave * 0.025;
        addPuff(0.48 + Math.cos(angle) * r, 0.40 + Math.sin(angle) * r,
          0.025, 0.45 * Math.sin(Math.PI * t));
      }
    }
    maskContext.globalAlpha = 1;
    const pixels = maskContext.getImageData(0, 0, gridCols, gridRows).data;
    setupContext(smoke);
    smoke.fillStyle = settings.smokeColor;
    for (let row = 0; row < gridRows; row++) {
      const lines = ["", "", ""];
      const used = [false, false, false];
      for (let col = 0; col < gridCols; col++) {
        const i = row * gridCols + col;
        const density = Math.min(255, pixels[i * 4 + 3] * settings.smokeDensity / 100);
        const visible = density >= 12 && grain[i] <= density * 2;
        const band = Math.min(2, Math.floor(density / 86));
        const tone = Math.min(smokeGlyphs.length - 1, Math.floor(Math.sqrt(density / 255) * smokeGlyphs.length));
        for (let b = 0; b < 3; b++) lines[b] += visible && b === band ? smokeGlyphs[tone] : " ";
        if (visible) used[band] = true;
      }
      for (let b = 0; b < 3; b++) {
        if (!used[b]) continue;
        smoke.globalAlpha = Math.min(1, (0.35 + b * 0.22) * settings.smokeBrightness / 100);
        smoke.fillText(lines[b], 0, row * cellHeight, gridCols * cellWidth);
      }
    }
    smoke.globalAlpha = 1;
  }

  function tick(now) {
    if (!lastFrame) lastFrame = now;
    const elapsed = now - lastFrame;
    if (elapsed >= 1000 / settings.frameRate) {
      time += Math.min(elapsed, 250) / 1000 * settings.smokeSpeed / 100;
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
    else if (name === "inkColor" || name === "backgroundColor" || name === "shadingDepth") {
      drawBackground();
      if (loaded && name !== "backgroundColor") drawFigure();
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
