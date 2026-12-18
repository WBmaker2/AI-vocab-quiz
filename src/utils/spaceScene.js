const TAU = Math.PI * 2;
const SHIP_ACCENT = [93, 226, 255];
const LANE_ACCENTS = ["#63e3ff", "#b6a4ff", "#ffbe7d"];
const POD_LANE_RGB = [
  [99, 227, 255],
  [182, 164, 255],
  [255, 190, 125],
];

const SECTOR_PALETTES = [
  {
    top: "#040a20",
    mid: "#08163e",
    bottom: "#102657",
    nebulaA: [82, 119, 255, 0.3],
    nebulaB: [70, 224, 255, 0.2],
    planetLight: "#a8f2ff",
    planetDark: "#1b3f99",
    planetGlow: [80, 200, 255, 0.26],
    ring: [166, 214, 255, 0.52],
  },
  {
    top: "#0c0724",
    mid: "#1a1048",
    bottom: "#291862",
    nebulaA: [178, 110, 255, 0.28],
    nebulaB: [88, 190, 255, 0.18],
    planetLight: "#ffc2e8",
    planetDark: "#592588",
    planetGlow: [205, 120, 255, 0.24],
    ring: [255, 196, 236, 0.48],
  },
  {
    top: "#03141f",
    mid: "#072a39",
    bottom: "#0c3d4e",
    nebulaA: [64, 225, 190, 0.22],
    nebulaB: [80, 140, 255, 0.2],
    planetLight: "#b6ffe6",
    planetDark: "#0f5967",
    planetGlow: [70, 230, 190, 0.24],
    ring: [162, 255, 228, 0.44],
  },
  {
    top: "#150a24",
    mid: "#30133e",
    bottom: "#481c4a",
    nebulaA: [255, 120, 165, 0.25],
    nebulaB: [255, 180, 96, 0.18],
    planetLight: "#ffe1ad",
    planetDark: "#8a3257",
    planetGlow: [255, 150, 140, 0.24],
    ring: [255, 210, 170, 0.46],
  },
  {
    top: "#041223",
    mid: "#0a2847",
    bottom: "#113d5b",
    nebulaA: [255, 205, 100, 0.2],
    nebulaB: [90, 220, 255, 0.22],
    planetLight: "#ffe9ad",
    planetDark: "#165d86",
    planetGlow: [255, 214, 120, 0.24],
    ring: [255, 230, 170, 0.5],
  },
];

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function rgba(color, alphaMultiplier = 1) {
  const [red, green, blue, alpha = 1] = color;
  return `rgba(${red}, ${green}, ${blue}, ${alpha * alphaMultiplier})`;
}

function shuffleWithRng(items, rng) {
  const copy = [...items];

  for (let index = copy.length - 1; index > 0; index -= 1) {
    const value = clamp(Number(rng()) || 0, 0, 0.999999);
    const swapIndex = Math.floor(value * (index + 1));
    [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
  }

  return copy;
}

function getLaneY(scene, lane) {
  const ratios = [0.2, 0.5, 0.8];
  return scene.height * (ratios[lane] ?? ratios[1]);
}

function createBackgroundStars(width, height) {
  const count = clamp(Math.round((width * height) / 8200), 36, 128);
  const stars = [];

  for (let index = 0; index < count; index += 1) {
    const depth = Math.random();
    const hueRoll = Math.random();

    stars.push({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.45 + depth * 1.55,
      depth,
      alpha: 0.38 + depth * 0.56,
      twinkle: Math.random() * TAU,
      twinkleSpeed: 0.6 + Math.random() * 1.8,
      hue:
        hueRoll < 0.16 ? "warm" : hueRoll < 0.42 ? "cyan" : "white",
    });
  }

  return stars;
}

export function createSpaceScene({ reducedMotion = false } = {}) {
  return {
    width: 960,
    height: 480,
    dpr: 1,
    compact: false,
    sized: false,
    reducedMotion: Boolean(reducedMotion),
    time: 0,
    paletteIndex: 0,
    waveSerial: 0,
    waveResolved: true,
    waveAge: 0,
    speed: 180,
    objects: [],
    particles: [],
    floaters: [],
    backgroundStars: createBackgroundStars(960, 480),
    ship: {
      x: 150,
      y: 240,
      targetLane: 1,
      angle: 0,
      invincible: 0,
      hitFlash: 0,
      glow: 0,
    },
    shake: 0,
    vignette: 0,
    warp: 0,
    phaseSeed: Math.random() * TAU,
  };
}

export function resizeSpaceScene(scene, width, height, dpr = 1) {
  const safeWidth = Math.max(1, Math.round(width));
  const safeHeight = Math.max(1, Math.round(height));
  const previousWidth = scene.width;
  const previousHeight = scene.height;
  const widthChanged = scene.sized && previousWidth !== safeWidth;
  const heightChanged = scene.sized && previousHeight !== safeHeight;

  scene.width = safeWidth;
  scene.height = safeHeight;
  scene.dpr = dpr;
  scene.compact = safeWidth < 560;
  scene.ship.x = clamp(safeWidth * 0.16, 68, 184);

  if (!scene.sized || widthChanged || heightChanged) {
    scene.backgroundStars = createBackgroundStars(safeWidth, safeHeight);
  }

  if (widthChanged && scene.objects.length > 0) {
    const ratio = safeWidth / previousWidth;

    scene.objects.forEach((object) => {
      object.x *= ratio;
    });
  }

  if (widthChanged || heightChanged || !scene.sized) {
    scene.ship.y = getLaneY(scene, scene.ship.targetLane);
    scene.ship.angle = 0;
  }

  scene.ship.x = clamp(safeWidth * 0.16, 68, 184);
  scene.sized = true;
}

function roundRectPath(ctx, x, y, width, height, radius) {
  const safeRadius = Math.min(radius, width / 2, height / 2);

  ctx.beginPath();
  ctx.moveTo(x + safeRadius, y);
  ctx.arcTo(x + width, y, x + width, y + height, safeRadius);
  ctx.arcTo(x + width, y + height, x, y + height, safeRadius);
  ctx.arcTo(x, y + height, x, y, safeRadius);
  ctx.arcTo(x, y, x + width, y, safeRadius);
  ctx.closePath();
}

function getPodFontStack(lang) {
  if (lang === "en") {
    return '"Trebuchet MS", "Nunito", "Arial Rounded MT Bold", sans-serif';
  }

  return '"Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
}

function measureTextWidth(ctx, text) {
  if (ctx && typeof ctx.measureText === "function") {
    return ctx.measureText(text).width;
  }

  return String(text).length * 9;
}

function wrapSpaceText(ctx, text, maxWidth, maxLines, font) {
  const clean = String(text ?? "").trim().replace(/\s+/g, " ");

  if (!clean) {
    return [""];
  }

  if (ctx) {
    ctx.font = font;
  }

  if (measureTextWidth(ctx, clean) <= maxWidth) {
    return [clean];
  }

  const words = clean.split(" ");
  const wordLines = [];
  let current = "";
  let wordTooLong = false;

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;

    if (measureTextWidth(ctx, candidate) <= maxWidth) {
      current = candidate;
      continue;
    }

    if (current) {
      wordLines.push(current);
      current = "";
    }

    if (measureTextWidth(ctx, word) > maxWidth) {
      wordTooLong = true;
      break;
    }

    current = word;
  }

  if (current) {
    wordLines.push(current);
  }

  if (!wordTooLong && wordLines.length <= maxLines) {
    return wordLines;
  }

  const charLines = [];
  let charLine = "";

  for (const character of clean) {
    if (character === " " && !charLine) {
      continue;
    }

    const candidate = charLine + character;

    if (measureTextWidth(ctx, candidate) <= maxWidth || !charLine) {
      charLine = candidate;
    } else {
      charLines.push(charLine.trimEnd());
      charLine = character === " " ? "" : character;
    }
  }

  if (charLine) {
    charLines.push(charLine.trimEnd());
  }

  if (charLines.length <= maxLines) {
    return charLines;
  }

  const clipped = charLines.slice(0, maxLines);
  let lastLine = clipped[clipped.length - 1];
  const ellipsis = "…";

  while (
    lastLine.length > 1 &&
    measureTextWidth(ctx, `${lastLine}${ellipsis}`) > maxWidth
  ) {
    lastLine = lastLine.slice(0, -1).trimEnd();
  }

  clipped[clipped.length - 1] = `${lastLine}${ellipsis}`;
  return clipped;
}

function measureSpacePod(ctx, text, lang, compact, canvasWidth) {
  const maxBoxWidth = Math.min(
    compact ? 172 : 248,
    Math.max(compact ? 118 : 140, canvasWidth * (compact ? 0.48 : 0.34)),
  );
  const padX = compact ? 19 : 23;
  const maxInnerWidth = Math.max(60, maxBoxWidth - padX * 2);
  const height = compact ? 46 : 52;
  const fontStack = getPodFontStack(lang);
  const startSize = compact ? 16 : 18;
  const minSize = compact ? 12 : 13;
  let selected = null;

  for (let size = startSize; size >= minSize; size -= 1) {
    const font = `800 ${size}px ${fontStack}`;
    const lines = wrapSpaceText(ctx, text, maxInnerWidth, 2, font);

    if (lines.length <= 2) {
      selected = { size, font, lines };
      break;
    }
  }

  if (!selected) {
    const size = minSize;
    const font = `800 ${size}px ${fontStack}`;
    const lines = wrapSpaceText(ctx, text, maxInnerWidth, 2, font);
    selected = { size, font, lines };
  }

  if (ctx) {
    ctx.font = selected.font;
  }

  const widest = Math.max(
    ...selected.lines.map((line) => measureTextWidth(ctx, line)),
  );
  const width = Math.round(
    Math.min(maxBoxWidth, Math.max(compact ? 94 : 108, widest + padX * 2)),
  );

  return {
    width,
    height,
    lines: selected.lines,
    fontSize: selected.size,
    font: selected.font,
    lineHeight: Math.round(selected.size * 1.16),
  };
}

export function startSpaceWave(
  scene,
  question,
  {
    ctx,
    speed = 180,
    rng = Math.random,
    paletteIndex = scene.paletteIndex,
  } = {},
) {
  const options = Array.isArray(question?.options)
    ? question.options.slice(0, 3)
    : [];
  const lanes = shuffleWithRng([0, 1, 2], rng);

  scene.waveSerial += 1;
  scene.waveResolved = options.length === 0;
  scene.waveAge = 0;
  scene.speed = Math.max(40, Number(speed) || 180);
  scene.paletteIndex = clamp(
    Math.trunc(Number(paletteIndex) || 0),
    0,
    SECTOR_PALETTES.length - 1,
  );
  scene.objects = [];
  scene.floaters = [];

  options.forEach((option, optionIndex) => {
    const lane = lanes[optionIndex] ?? optionIndex;
    const metrics = measureSpacePod(
      ctx,
      option.text,
      option.lang,
      scene.compact,
      scene.width,
    );

    scene.objects.push({
      id: `pod-${scene.waveSerial}-${optionIndex}`,
      kind: "pod",
      lane,
      x: scene.width + 76,
      width: metrics.width,
      height: metrics.height,
      lines: metrics.lines,
      fontSize: metrics.fontSize,
      font: metrics.font,
      lineHeight: metrics.lineHeight,
      text: option.text,
      lang: option.lang,
      optionId: option.id,
      correct: Boolean(option.correct),
      accent: LANE_ACCENTS[lane] ?? LANE_ACCENTS[0],
      accentRgb: POD_LANE_RGB[lane] ?? POD_LANE_RGB[0],
      bob: rng() * TAU,
      resolved: false,
    });
  });

  const starCount = rng() < 0.7 ? 2 : 1;
  const starLanes = shuffleWithRng([0, 1, 2], rng);
  const baseStarRadius = scene.compact ? 10 : 12;

  for (let index = 0; index < starCount; index += 1) {
    scene.objects.push({
      id: `star-${scene.waveSerial}-${index}`,
      kind: "star",
      lane: starLanes[index] ?? index,
      // Stars start between the ship and the pod gate so they reach the ship
      // before the word pods, instead of being cleared before the ship meets them.
      x: scene.width * (index === 0 ? 0.58 : 0.82),
      width: baseStarRadius * 2.4,
      height: baseStarRadius * 2.4,
      radius: baseStarRadius + (index === 1 && !scene.compact ? 1 : 0),
      spin: rng() * TAU,
      resolved: false,
    });
  }
}

function addSpaceFloater(
  scene,
  text,
  x,
  y,
  color,
  { size = 18, life = 1.05, vy = -40 } = {},
) {
  const margin = 52;

  scene.floaters.push({
    x: clamp(x, margin, scene.width - margin),
    y: clamp(y, 28, scene.height - 20),
    text,
    color,
    size: scene.compact ? Math.max(14, size - 2) : size,
    life,
    maxLife: life,
    vy,
  });

  if (scene.floaters.length > 8) {
    scene.floaters.splice(0, scene.floaters.length - 8);
  }
}

function spawnSpaceBurst(
  scene,
  x,
  y,
  {
    count = 14,
    colors = ["#6ef0c2", "#59e1ff", "#ffd166"],
    speed = 145,
    life = 0.62,
    gravity = 70,
    size = 3.4,
  } = {},
) {
  const safeCount = scene.reducedMotion ? Math.min(count, 6) : count;

  for (let index = 0; index < safeCount; index += 1) {
    const angle = Math.random() * TAU;
    const magnitude = speed * (0.32 + Math.random() * 0.9);
    const particleLife = life * (0.6 + Math.random() * 0.65);

    scene.particles.push({
      x,
      y,
      vx: Math.cos(angle) * magnitude,
      vy: Math.sin(angle) * magnitude,
      life: particleLife,
      maxLife: particleLife,
      size: size * (0.5 + Math.random() * 0.9),
      color: colors[index % colors.length],
      shape: index % 4 === 0 ? "spark" : "dot",
      rot: Math.random() * TAU,
      spin: (Math.random() - 0.5) * 10,
      gravity,
    });
  }

  if (scene.particles.length > 220) {
    scene.particles.splice(0, scene.particles.length - 220);
  }
}

function triggerCorrectEffects(scene, pod, laneY, points, firstTry) {
  scene.warp = scene.reducedMotion ? 0.35 : 1;
  scene.ship.glow = 1;
  spawnSpaceBurst(scene, pod.x, laneY, {
    count: 24,
    colors: ["#6ef0c2", "#59e1ff", "#ffffff", "#ffd166"],
    speed: 180,
    life: 0.7,
    gravity: 30,
    size: 3.8,
  });
  addSpaceFloater(scene, `+${points}`, pod.x, laneY - 24, "#ffe08a", {
    size: 22,
    life: 1.1,
  });

  if (firstTry && !scene.compact) {
    addSpaceFloater(scene, "정답!", pod.x, laneY - 54, "#b8ffea", {
      size: 16,
      life: 0.85,
      vy: -24,
    });
  }
}

function triggerWrongEffects(scene, pod, laneY, failed) {
  scene.ship.hitFlash = 1;
  scene.ship.invincible = 1.15;
  scene.vignette = 1;

  if (!scene.reducedMotion) {
    scene.shake = failed ? 1.1 : 0.85;
  }

  spawnSpaceBurst(scene, pod.x, laneY, {
    count: failed ? 24 : 16,
    colors: ["#ff6b81", "#ffb199", "#ffd6dd"],
    speed: 150,
    life: 0.58,
    gravity: 110,
    size: 3.2,
  });
  addSpaceFloater(scene, "앗!", pod.x, laneY - 26, "#ff9aab", {
    size: 20,
    life: 0.9,
  });
}

function triggerStarEffects(scene, star, laneY, points) {
  spawnSpaceBurst(scene, star.x, laneY, {
    count: 10,
    colors: ["#ffd166", "#fff2b8", "#ffb347"],
    speed: 105,
    life: 0.52,
    gravity: 10,
    size: 2.6,
  });
  addSpaceFloater(scene, `+${points}`, star.x, laneY - 20, "#ffe08a", {
    size: 16,
    life: 0.8,
    vy: -32,
  });
}

export function stepSpaceScene(
  scene,
  rawDeltaSeconds,
  { active = true, onPodContact, onStarContact, onWaveMissed } = {},
) {
  const dt = clamp(Number(rawDeltaSeconds) || 0, 0, 0.3);

  if (dt <= 0) {
    return;
  }

  scene.time += dt;

  if (active) {
    scene.waveAge += dt;
  }

  const ship = scene.ship;
  const targetY = getLaneY(scene, ship.targetLane);
  const follow = 1 - Math.exp(-dt * 19);

  ship.y += (targetY - ship.y) * follow;

  if (Math.abs(targetY - ship.y) < 0.5) {
    ship.y = targetY;
  }

  const desiredAngle = clamp(
    (targetY - ship.y) / 95,
    -0.26,
    0.26,
  );

  ship.angle +=
    (desiredAngle * (scene.reducedMotion ? 0.35 : 1) - ship.angle) *
    (1 - Math.exp(-dt * 14));
  ship.invincible = Math.max(0, ship.invincible - dt);
  ship.hitFlash = Math.max(0, ship.hitFlash - dt * 4.5);
  ship.glow = Math.max(0, ship.glow - dt * 2.4);
  scene.warp = Math.max(0, scene.warp - dt * 1.45);
  scene.shake = Math.max(0, scene.shake - dt * 3.2);
  scene.vignette = Math.max(0, scene.vignette - dt * 2.1);

  for (const particle of scene.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += (particle.gravity ?? 0) * dt;
    particle.vx *= Math.max(0, 1 - dt * 1.4);
    particle.rot = (particle.rot ?? 0) + (particle.spin ?? 0) * dt;
    particle.life -= dt;
  }

  scene.particles = scene.particles.filter((particle) => particle.life > 0);

  for (const floater of scene.floaters) {
    floater.y += floater.vy * dt;
    floater.life -= dt;
  }

  scene.floaters = scene.floaters.filter((floater) => floater.life > 0);

  if (!active || scene.waveResolved) {
    return;
  }

  const substeps = Math.max(1, Math.ceil(dt / 0.032));
  const subDelta = dt / substeps;
  const laneGap = scene.height * 0.3;
  const podLaneThreshold = Math.min(48, laneGap * 0.42);
  const starLaneThreshold = Math.min(38, laneGap * 0.34);

  for (let step = 0; step < substeps; step += 1) {
    if (scene.waveResolved) {
      break;
    }

    for (const object of scene.objects) {
      if (object.resolved) {
        continue;
      }

      object.x -= scene.speed * subDelta;
      const laneY = getLaneY(scene, object.lane);
      const verticalGap = Math.abs(scene.ship.y - laneY);

      if (object.kind === "star") {
        const horizontalReach = object.radius + 26;

        if (
          Math.abs(object.x - scene.ship.x) <= horizontalReach &&
          verticalGap <= starLaneThreshold
        ) {
          object.resolved = true;
          const result = onStarContact?.(object, scene);
          const points = Math.max(0, Number(result?.points) || 0);
          triggerStarEffects(scene, object, laneY, points);
        }

        continue;
      }

      if (object.kind !== "pod") {
        continue;
      }

      const horizontalReach = object.width / 2 + 31;

      if (
        Math.abs(object.x - scene.ship.x) <= horizontalReach &&
        verticalGap <= podLaneThreshold
      ) {
        object.resolved = true;
        const result = onPodContact?.(object, scene) ?? {
          outcome: "ignored",
        };

        if (result.outcome === "correct") {
          triggerCorrectEffects(
            scene,
            object,
            laneY,
            Math.max(0, Number(result.points) || 0),
            Boolean(result.firstTry),
          );
          scene.waveResolved = true;
          scene.objects.forEach((entry) => {
            entry.resolved = true;
          });
          scene.objects = [];
          break;
        }

        if (result.outcome === "wrong") {
          const failed = Boolean(result.failed);

          triggerWrongEffects(scene, object, laneY, failed);
          scene.objects = scene.objects.filter((entry) => entry !== object);

          if (failed) {
            scene.waveResolved = true;
            scene.objects.forEach((entry) => {
              entry.resolved = true;
            });
            scene.objects = [];
            break;
          }
        } else {
          scene.objects = scene.objects.filter((entry) => entry !== object);
        }
      }
    }
  }

  if (scene.waveResolved) {
    return;
  }

  scene.objects = scene.objects.filter((object) => {
    const halfWidth = object.kind === "star" ? object.radius : object.width / 2;
    return !object.resolved && object.x > -halfWidth - 70;
  });

  const hasCorrectPod = scene.objects.some(
    (object) => object.kind === "pod" && object.correct && !object.resolved,
  );

  if (!hasCorrectPod && scene.waveAge > 0.25) {
    scene.waveResolved = true;
    scene.objects = scene.objects.filter((object) => object.kind === "star");
    onWaveMissed?.(scene);
  }
}

function drawGlow(ctx, x, y, radius, color, alpha = 1) {
  if (radius <= 0) {
    return;
  }

  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);

  gradient.addColorStop(0, rgba(color, alpha));
  gradient.addColorStop(0.42, rgba(color, alpha * 0.45));
  gradient.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fill();
}

function drawSpaceBackground(ctx, scene, palette) {
  const { width, height, time } = scene;
  const background = ctx.createLinearGradient(0, 0, 0, height);

  background.addColorStop(0, palette.top);
  background.addColorStop(0.55, palette.mid);
  background.addColorStop(1, palette.bottom);
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);

  const drift = scene.reducedMotion ? 0 : Math.sin(time * 0.06 + scene.phaseSeed);

  drawGlow(
    ctx,
    width * 0.16 + drift * width * 0.03,
    height * 0.22,
    Math.max(width, height) * 0.5,
    palette.nebulaA,
    1,
  );
  drawGlow(
    ctx,
    width * 0.74 - drift * width * 0.025,
    height * 0.68,
    Math.max(width, height) * 0.48,
    palette.nebulaB,
    1,
  );
  drawGlow(
    ctx,
    width * 0.5,
    height * 1.02,
    Math.max(width, height) * 0.55,
    [...palette.nebulaA.slice(0, 3), 0.14],
    1,
  );

  const diagonal = ctx.createLinearGradient(0, height * 0.15, width, height * 0.75);

  diagonal.addColorStop(0, "rgba(255, 255, 255, 0)");
  diagonal.addColorStop(0.45, "rgba(180, 218, 255, 0.035)");
  diagonal.addColorStop(0.55, "rgba(180, 218, 255, 0.05)");
  diagonal.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = diagonal;
  ctx.fillRect(0, 0, width, height);
}

function drawPlanet(ctx, scene, palette) {
  const { width, height, time } = scene;
  const radius = clamp(width * 0.085, 44, 90);
  const drift = scene.reducedMotion ? 0 : Math.sin(time * 0.07 + scene.phaseSeed);
  const centerX = width * 0.82 + drift * 14;
  const centerY = height * 0.23;
  const ringTilt = -0.36;

  drawGlow(ctx, centerX, centerY, radius * 2.15, palette.planetGlow, 1);

  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(ringTilt);

  ctx.strokeStyle = rgba(palette.ring, 0.72);
  ctx.lineWidth = Math.max(2, radius * 0.07);
  ctx.beginPath();
  ctx.ellipse(0, 0, radius * 1.72, radius * 0.44, 0, Math.PI, TAU);
  ctx.stroke();

  ctx.restore();

  const sphere = ctx.createRadialGradient(
    centerX - radius * 0.36,
    centerY - radius * 0.42,
    radius * 0.08,
    centerX,
    centerY,
    radius * 1.1,
  );

  sphere.addColorStop(0, palette.planetLight);
  sphere.addColorStop(0.48, palette.planetDark);
  sphere.addColorStop(1, palette.top);
  ctx.fillStyle = sphere;
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, TAU);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, TAU);
  ctx.clip();
  ctx.fillStyle = "rgba(255, 255, 255, 0.08)";

  for (let band = -2; band <= 2; band += 1) {
    ctx.beginPath();
    ctx.ellipse(
      centerX + band * radius * 0.1,
      centerY + band * radius * 0.26,
      radius * 1.04,
      radius * 0.12,
      -0.22,
      0,
      TAU,
    );
    ctx.fill();
  }

  ctx.restore();

  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(ringTilt);
  ctx.strokeStyle = rgba(palette.ring, 0.95);
  ctx.lineWidth = Math.max(2, radius * 0.07);
  ctx.beginPath();
  ctx.ellipse(0, 0, radius * 1.72, radius * 0.44, 0, 0, Math.PI);
  ctx.stroke();
  ctx.strokeStyle = rgba(palette.ring, 0.45);
  ctx.lineWidth = Math.max(1, radius * 0.035);
  ctx.beginPath();
  ctx.ellipse(0, 0, radius * 1.92, radius * 0.52, 0, 0, Math.PI);
  ctx.stroke();
  ctx.restore();

  const moonX = width * 0.25 - drift * 8;
  const moonY = height * 0.87;
  const moonRadius = clamp(width * 0.013, 8, 14);

  ctx.fillStyle = "rgba(205, 226, 255, 0.26)";
  ctx.beginPath();
  ctx.arc(moonX, moonY, moonRadius, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "rgba(5, 12, 34, 0.4)";
  ctx.beginPath();
  ctx.arc(moonX + moonRadius * 0.32, moonY - moonRadius * 0.2, moonRadius * 0.82, 0, TAU);
  ctx.fill();
}

function drawBackgroundStars(ctx, scene, palette) {
  const { width, height, time } = scene;
  const span = width + 24;
  const warp = scene.reducedMotion ? 0 : scene.warp;

  for (const star of scene.backgroundStars) {
    const speed = 7 + star.depth * 28;
    const x = (((star.x - time * speed) % span) + span) % span - 12;
    const twinkle = scene.reducedMotion
      ? 1
      : 0.62 + 0.38 * Math.sin(time * star.twinkleSpeed + star.twinkle);
    const alpha = star.alpha * twinkle * (0.86 + warp * 0.3);
    const color =
      star.hue === "warm"
        ? "255, 224, 176"
        : star.hue === "cyan"
          ? "150, 231, 255"
          : "235, 244, 255";

    if (warp > 0.05) {
      const streakLength = warp * (18 + star.depth * 54);

      ctx.strokeStyle = `rgba(${color}, ${Math.min(1, alpha + warp * 0.25)})`;
      ctx.lineWidth = Math.max(0.8, star.r * 0.85);
      ctx.beginPath();
      ctx.moveTo(x, star.y);
      ctx.lineTo(x + streakLength, star.y);
      ctx.stroke();
    } else {
      ctx.fillStyle = `rgba(${color}, ${alpha})`;
      ctx.beginPath();
      ctx.arc(x, star.y, star.r, 0, TAU);
      ctx.fill();
    }

    if (star.depth > 0.8) {
      ctx.strokeStyle = `rgba(${color}, ${alpha * 0.5})`;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x - star.r * 2.6, star.y);
      ctx.lineTo(x + star.r * 2.6, star.y);
      ctx.moveTo(x, star.y - star.r * 2.6);
      ctx.lineTo(x, star.y + star.r * 2.6);
      ctx.stroke();
    }
  }

  if (!scene.reducedMotion) {
    const cycle = (time + scene.phaseSeed * 2.3) % 9.5;

    if (cycle < 1) {
      const progress = cycle;
      const alpha = Math.sin(progress * Math.PI);
      const startX = width * (0.78 - progress * 0.45);
      const startY = height * (0.1 + progress * 0.16);
      const streak = ctx.createLinearGradient(
        startX,
        startY,
        startX + 86,
        startY - 38,
      );

      streak.addColorStop(0, `rgba(205, 235, 255, ${alpha * 0.9})`);
      streak.addColorStop(1, "rgba(205, 235, 255, 0)");
      ctx.strokeStyle = streak;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(startX + 86, startY - 38);
      ctx.stroke();
    }
  }

  ctx.fillStyle = rgba(palette.nebulaB, 0.05);
  ctx.fillRect(0, 0, width, 2);
}

function drawLaneGuides(ctx, scene) {
  const { width, height } = scene;
  const laneRatios = [0.2, 0.5, 0.8];
  const separatorRatios = [0.35, 0.65];

  ctx.save();
  ctx.setLineDash([3, 13]);
  ctx.lineCap = "round";
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = "rgba(160, 196, 255, 0.13)";

  for (const ratio of separatorRatios) {
    const y = height * ratio;

    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  ctx.setLineDash([]);

  laneRatios.forEach((ratio, lane) => {
    const y = height * ratio;
    const active = lane === scene.ship.targetLane;

    ctx.strokeStyle = active
      ? "rgba(111, 231, 255, 0.62)"
      : "rgba(165, 195, 255, 0.2)";
    ctx.lineWidth = active ? 4 : 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(11, y - 16);
    ctx.lineTo(11, y + 16);
    ctx.stroke();

    ctx.strokeStyle = active
      ? "rgba(111, 231, 255, 0.5)"
      : "rgba(165, 195, 255, 0.16)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(width - 24, y - 7);
    ctx.lineTo(width - 31, y);
    ctx.lineTo(width - 24, y + 7);
    ctx.stroke();
  });

  ctx.restore();
}

function drawPod(ctx, scene, pod) {
  const { time, reducedMotion } = scene;
  const laneY = getLaneY(scene, pod.lane);
  const y = laneY + (reducedMotion ? 0 : Math.sin(time * 3 + pod.bob) * 2.4);
  const width = pod.width;
  const height = pod.height;
  const x = pod.x - width / 2;
  const top = y - height / 2;

  drawGlow(ctx, pod.x + width * 0.44, y, height * 1.15, pod.accentRgb, 0.2);

  ctx.save();
  ctx.shadowColor = pod.accent;
  ctx.shadowBlur = scene.compact ? 12 : 16;
  roundRectPath(ctx, x, top, width, height, height / 2);

  const fill = ctx.createLinearGradient(x, top, x, top + height);

  fill.addColorStop(0, "#fbfdff");
  fill.addColorStop(0.52, "#e3eeff");
  fill.addColorStop(1, "#bed3fa");
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = pod.accent;
  ctx.lineWidth = scene.compact ? 2 : 2.4;
  ctx.stroke();

  ctx.strokeStyle = "rgba(255, 255, 255, 0.8)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x + height * 0.52, top + 4.5);
  ctx.lineTo(x + width - height * 0.52, top + 4.5);
  ctx.stroke();

  ctx.fillStyle = pod.accent;
  ctx.beginPath();
  ctx.arc(x + 10.5, y, 3.1, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
  ctx.beginPath();
  ctx.arc(x + 10.5, y, 1.2, 0, TAU);
  ctx.fill();

  ctx.fillStyle = pod.accent;
  ctx.beginPath();
  ctx.arc(x + width - 10.5, y, 3.1, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
  ctx.beginPath();
  ctx.arc(x + width - 10.5, y, 1.2, 0, TAU);
  ctx.fill();

  ctx.fillStyle = "#112652";
  ctx.font = pod.font;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  if (pod.lines.length === 1) {
    ctx.fillText(pod.lines[0], pod.x, y + 1, width - 34);
  } else {
    const lineOffset = pod.lineHeight * 0.48;

    ctx.fillText(pod.lines[0], pod.x, y - lineOffset + 1, width - 34);
    ctx.fillText(pod.lines[1], pod.x, y + lineOffset + 1, width - 34);
  }

  ctx.restore();
}

function drawStarShape(ctx, x, y, outerRadius, innerRadius, rotation = 0) {
  ctx.beginPath();

  for (let index = 0; index < 10; index += 1) {
    const angle = -Math.PI / 2 + rotation + (index * Math.PI) / 5;
    const radius = index % 2 === 0 ? outerRadius : innerRadius;
    const pointX = x + Math.cos(angle) * radius;
    const pointY = y + Math.sin(angle) * radius;

    if (index === 0) {
      ctx.moveTo(pointX, pointY);
    } else {
      ctx.lineTo(pointX, pointY);
    }
  }

  ctx.closePath();
}

function drawStar(ctx, scene, star) {
  const { time, reducedMotion } = scene;
  const laneY = getLaneY(scene, star.lane);
  const y = laneY + (reducedMotion ? 0 : Math.sin(time * 3.4 + star.spin) * 3);
  const pulse = reducedMotion ? 1 : 1 + Math.sin(time * 5 + star.spin) * 0.08;
  const radius = star.radius * pulse;
  const rotation = reducedMotion ? star.spin : time * 1.35 + star.spin;

  drawGlow(ctx, star.x, y, radius * 2.9, [255, 200, 84, 0.42], 1);

  ctx.save();
  ctx.shadowColor = "rgba(255, 200, 80, 0.9)";
  ctx.shadowBlur = 14;
  drawStarShape(ctx, star.x, y, radius, radius * 0.48, rotation);

  const fill = ctx.createLinearGradient(
    star.x - radius,
    y - radius,
    star.x + radius,
    y + radius,
  );

  fill.addColorStop(0, "#fff8c9");
  fill.addColorStop(0.55, "#ffd15c");
  fill.addColorStop(1, "#ffa92e");
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "#fff2b4";
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
  ctx.beginPath();
  ctx.arc(star.x - radius * 0.25, y - radius * 0.3, radius * 0.16, 0, TAU);
  ctx.fill();

  if (!reducedMotion) {
    const sparkle = radius * 1.85;
    ctx.strokeStyle = "rgba(255, 232, 155, 0.55)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(star.x - sparkle, y);
    ctx.lineTo(star.x + sparkle, y);
    ctx.moveTo(star.x, y - sparkle);
    ctx.lineTo(star.x, y + sparkle);
    ctx.stroke();
  }

  ctx.restore();
}

function drawShip(ctx, scene) {
  const { ship, time, reducedMotion } = scene;
  const scale = scene.compact ? 0.92 : 1.1;
  const bob = reducedMotion ? 0 : Math.sin(time * 2.8) * 2.3;
  const flicker = reducedMotion ? 0.84 : 0.84 + Math.sin(time * 34) * 0.14;
  const shipX = ship.x;
  const shipY = ship.y + bob;

  if (ship.glow > 0) {
    drawGlow(ctx, shipX, shipY, 92, SHIP_ACCENT, ship.glow * 0.42);
  }

  if (!reducedMotion) {
    drawGlow(ctx, shipX - 4, shipY + 16, 38, [93, 226, 255, 0.2], 1);
  }

  if (ship.invincible > 0) {
    const pulse = 1 + Math.sin(time * 14) * 0.04;
    const alpha = Math.min(1, ship.invincible * 1.4) * 0.58;

    ctx.save();
    ctx.strokeStyle = `rgba(110, 231, 255, ${alpha})`;
    ctx.lineWidth = 2.2;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.ellipse(shipX, shipY, 60 * scale * pulse, 45 * scale * pulse, 0, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(shipX, shipY);
  ctx.rotate(ship.angle * (reducedMotion ? 0.35 : 0.9));
  ctx.scale(scale, scale);

  // Twin ion engines behind the saucer hull.
  [-12, 12].forEach((offsetY, index) => {
    const beamLength = (index === 0 ? 30 : 26) * flicker;
    const beam = ctx.createLinearGradient(-28, 0, -30 - beamLength, 0);

    beam.addColorStop(0, "rgba(215, 255, 248, 0.95)");
    beam.addColorStop(0.35, "rgba(93, 226, 255, 0.82)");
    beam.addColorStop(1, "rgba(93, 226, 255, 0)");
    ctx.save();
    ctx.shadowColor = "rgba(93, 226, 255, 0.75)";
    ctx.shadowBlur = 12;
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(-26, offsetY - 4.6);
    ctx.quadraticCurveTo(-42, offsetY - 3.4, -30 - beamLength, offsetY);
    ctx.quadraticCurveTo(-42, offsetY + 3.4, -26, offsetY + 4.6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = "#154a78";
    roundRectPath(ctx, -37, offsetY - 7.4, 18, 14.8, 6.5);
    ctx.fill();
    ctx.strokeStyle = "#152652";
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.fillStyle = "#8df6ff";
    ctx.beginPath();
    ctx.ellipse(-35, offsetY, 2.4, 4.8, 0, 0, TAU);
    ctx.fill();
  });

  // Top sensor stalk with a small cyan beacon.
  ctx.strokeStyle = "#152652";
  ctx.lineWidth = 2.4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-17, -8);
  ctx.lineTo(-23, -22);
  ctx.stroke();
  ctx.fillStyle = "#8ff6ff";
  ctx.beginPath();
  ctx.arc(-23.5, -23, 3.4, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = "#152652";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Saucer dome canopy.
  const dome = ctx.createRadialGradient(2, -18, 2, 7, -11, 22);

  dome.addColorStop(0, "#f2feff");
  dome.addColorStop(0.34, "#8eeaff");
  dome.addColorStop(0.78, "#3b9de6");
  dome.addColorStop(1, "#1b5c9f");
  ctx.fillStyle = dome;
  ctx.beginPath();
  ctx.moveTo(-15, -5);
  ctx.bezierCurveTo(-12, -25, 25, -26, 29, -5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#152652";
  ctx.lineWidth = 2.8;
  ctx.lineJoin = "round";
  ctx.stroke();

  // Canopy reflections.
  ctx.strokeStyle = "rgba(255, 255, 255, 0.82)";
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(7, -10, 12.5, Math.PI * 1.08, Math.PI * 1.48);
  ctx.stroke();
  ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
  ctx.beginPath();
  ctx.arc(-1, -16, 2.3, 0, TAU);
  ctx.fill();

  // Wide saucer hull with a warm gold-to-orange gradient.
  ctx.save();
  ctx.shadowColor = "rgba(4, 12, 38, 0.38)";
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 5;
  const hull = ctx.createLinearGradient(0, -13, 0, 23);

  hull.addColorStop(0, "#fff4c2");
  hull.addColorStop(0.36, "#ffd56b");
  hull.addColorStop(0.74, "#ffa64b");
  hull.addColorStop(1, "#b95b2e");
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.ellipse(0, 4.5, 38, 17, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "#152652";
  ctx.lineWidth = 2.8;
  ctx.stroke();

  // Underside shade and rim stripe.
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 4.5, 37, 16.2, 0, 0, TAU);
  ctx.clip();
  ctx.fillStyle = "rgba(103, 43, 22, 0.24)";
  ctx.beginPath();
  ctx.ellipse(5, 18.5, 34, 10, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 250, 226, 0.68)";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(0, 6.5, 30.5, 11.6, 0, 0.15, Math.PI - 0.15);
  ctx.stroke();
  ctx.restore();

  // Hull top highlight.
  ctx.strokeStyle = "rgba(255, 255, 255, 0.7)";
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(0, 4.5, 33, Math.PI * 1.12, Math.PI * 1.45);
  ctx.stroke();

  // Rim running lights and front headlight.
  const lights = [
    [-25, 10.5, 2.5],
    [0, 15.3, 2.7],
    [25, 10.5, 2.5],
  ];

  ctx.save();
  ctx.shadowColor = "rgba(93, 226, 255, 0.9)";
  ctx.shadowBlur = 9;
  ctx.fillStyle = "#63e3ff";
  lights.forEach(([x, y, radius]) => {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
  });
  ctx.restore();
  lights.forEach(([x, y, radius]) => {
    ctx.strokeStyle = "rgba(21, 38, 82, 0.65)";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.stroke();
  });

  ctx.save();
  ctx.shadowColor = "rgba(255, 245, 196, 0.9)";
  ctx.shadowBlur = 10;
  ctx.fillStyle = "#fff7cc";
  ctx.beginPath();
  ctx.arc(34.3, 4.5, 3.3, 0, TAU);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "#152652";
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.arc(34.3, 4.5, 3.3, 0, TAU);
  ctx.stroke();

  // Tiny service hatch on the hull.
  ctx.fillStyle = "rgba(21, 38, 82, 0.2)";
  roundRectPath(ctx, 13, 5.5, 11, 5, 2.5);
  ctx.fill();

  ctx.restore();

  if (ship.hitFlash > 0) {
    drawGlow(ctx, shipX, shipY, 82, [255, 107, 129, 0.55], ship.hitFlash * 0.6);
  }
}

function drawParticles(ctx, scene) {
  for (const particle of scene.particles) {
    const alpha = clamp(particle.life / particle.maxLife, 0, 1);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(particle.x, particle.y);
    ctx.rotate(particle.rot ?? 0);
    ctx.fillStyle = particle.color;

    if (particle.shape === "spark") {
      ctx.fillRect(-particle.size * 1.3, -particle.size * 0.32, particle.size * 2.6, particle.size * 0.64);
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, particle.size, 0, TAU);
      ctx.fill();
    }

    ctx.restore();
  }
}

function drawFloaters(ctx, scene) {
  for (const floater of scene.floaters) {
    const progress = clamp(floater.life / floater.maxLife, 0, 1);
    const alpha = Math.min(1, progress * 1.8);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `900 ${floater.size}px "Noto Sans KR", "Apple SD Gothic Neo", "Trebuchet MS", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(5, 11, 32, 0.72)";
    ctx.lineWidth = 4;
    ctx.strokeText(floater.text, floater.x, floater.y);
    ctx.fillStyle = floater.color;
    ctx.fillText(floater.text, floater.x, floater.y);
    ctx.restore();
  }
}

function drawVignette(ctx, scene) {
  if (scene.vignette <= 0.01) {
    return;
  }

  const { width, height } = scene;
  const gradient = ctx.createRadialGradient(
    width / 2,
    height / 2,
    Math.min(width, height) * 0.28,
    width / 2,
    height / 2,
    Math.max(width, height) * 0.72,
  );

  gradient.addColorStop(0, "rgba(255, 107, 129, 0)");
  gradient.addColorStop(1, `rgba(255, 86, 116, ${scene.vignette * 0.32})`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
}

export function drawSpaceScene(ctx, scene) {
  const palette =
    SECTOR_PALETTES[scene.paletteIndex] ?? SECTOR_PALETTES[0];
  const { width, height } = scene;

  if (!ctx || width <= 0 || height <= 0) {
    return;
  }

  ctx.save();
  ctx.clearRect(0, 0, width, height);
  drawSpaceBackground(ctx, scene, palette);
  drawPlanet(ctx, scene, palette);
  drawBackgroundStars(ctx, scene, palette);
  drawLaneGuides(ctx, scene);

  const shakeX = scene.reducedMotion
    ? 0
    : Math.sin(scene.time * 74) * scene.shake * 5;
  const shakeY = scene.reducedMotion
    ? 0
    : Math.cos(scene.time * 59) * scene.shake * 4;

  ctx.save();
  ctx.translate(shakeX, shakeY);

  for (const object of scene.objects) {
    if (object.kind === "star" && !object.resolved) {
      drawStar(ctx, scene, object);
    }
  }

  for (const object of scene.objects) {
    if (object.kind === "pod" && !object.resolved) {
      drawPod(ctx, scene, object);
    }
  }

  drawShip(ctx, scene);
  drawParticles(ctx, scene);
  drawFloaters(ctx, scene);
  ctx.restore();

  drawVignette(ctx, scene);
  ctx.restore();
}

export function resetSpaceSceneEffects(scene) {
  scene.objects = [];
  scene.particles = [];
  scene.floaters = [];
  scene.waveResolved = true;
  scene.waveAge = 0;
  scene.shake = 0;
  scene.vignette = 0;
  scene.warp = 0;
  scene.ship.invincible = 0;
  scene.ship.hitFlash = 0;
  scene.ship.glow = 0;
  scene.ship.angle = 0;
  scene.ship.y = getLaneY(scene, scene.ship.targetLane);
}

export { getLaneY as getSpaceSceneLaneY };
