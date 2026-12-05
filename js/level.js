// Builds a random level: two mirrored staircases of floating platforms with
// gaps between them, meeting at a peak in the middle.

const STEP_DX_MIN = 118; // center-to-center, so the edge gap is at least ~48
const STEP_DX_MAX = 160;
const STEP_DY_MIN = 72;
const STEP_DY_MAX = 92;
const SIDE_BAND_LEFT = 90;
const SIDE_BAND_RIGHT = PEAK_X - 125;

function jitter(n = 2.5) {
  return rand(-n, n);
}

function makePlatform(x, y, w, kind) {
  const h = PLATFORM_H;
  const left = x - w / 2;
  const top = y - h / 2;
  const corners = [
    [left + jitter(), top + jitter()],
    [left + w + jitter(), top + jitter()],
    [left + w + jitter(), top + h + jitter()],
    [left + jitter(), top + h + jitter()],
  ];
  const hatch = [];
  for (let k = 10; k < w; k += 12) hatch.push(left + k);
  return { x, y, w, h, top, kind, corners, hatch, chainIndex: -1 };
}

// Generates the left staircase from the peak downwards, so the last step is
// always within jumping distance of the peak. Longer staircases zigzag.
function generateSide(steps) {
  const ys = [];
  let y = -rand(STEP_DY_MIN + 3, STEP_DY_MAX);
  for (let i = 0; i < steps; i++) {
    ys.push(y);
    y -= rand(STEP_DY_MIN, STEP_DY_MAX);
  }
  const peakY = y;

  const xs = new Array(steps);
  xs[steps - 1] = PEAK_X - rand(125, 160);
  let dir = -1;
  for (let i = steps - 2; i >= 0; i--) {
    const dx = rand(STEP_DX_MIN, STEP_DX_MAX);
    let nx = xs[i + 1] + dir * dx;
    if (nx < SIDE_BAND_LEFT || nx > SIDE_BAND_RIGHT) {
      dir = -dir;
      nx = xs[i + 1] + dir * dx;
    }
    xs[i] = nx;
  }
  return { xs, ys, peakY };
}

// ---------- Crazy levels (CRAZY_LEVELS = true) ----------
// Every pair of neighbouring steps must stay jumpable: at most STEP_DY_MAX up and a
// horizontal gap the slowest computer (speed 0.6) can still clear.

const CRAZY_DX_MIN = 105;
const CRAZY_DX_MAX = 160;
const CRAZY_DY_UP_MIN = 50;
const CRAZY_DIP_CHANCE = 0.22;
const CRAZY_TURN_CHANCE = 0.3;

const randInt = (min, max) => Math.floor(rand(min, max + 1));

// Heights from the ground up. Sometimes a step dips below the previous one.
function crazyHeights(steps) {
  const ys = [-rand(STEP_DY_MIN + 3, STEP_DY_MAX)];
  for (let i = 1; i < steps; i++) {
    const prev = ys[i - 1];
    const dipped = i > 1 && ys[i - 1] > ys[i - 2];
    const dip = !dipped && Math.random() < CRAZY_DIP_CHANCE ? rand(25, 55) : 0;
    ys.push(dip && prev + dip < -70 ? prev + dip : prev - rand(CRAZY_DY_UP_MIN, STEP_DY_MAX));
  }
  return ys;
}

// x positions for the left side, from the peak downwards, turning at random.
function crazyXs(steps) {
  const xs = new Array(steps);
  xs[steps - 1] = PEAK_X - rand(125, 160);
  let dir = -1;
  for (let i = steps - 2; i >= 0; i--) {
    if (Math.random() < CRAZY_TURN_CHANCE) dir = -dir;
    const dx = rand(CRAZY_DX_MIN, CRAZY_DX_MAX);
    let nx = xs[i + 1] + dir * dx;
    if (nx < SIDE_BAND_LEFT || nx > SIDE_BAND_RIGHT) {
      dir = -dir;
      nx = xs[i + 1] + dir * dx;
    }
    xs[i] = nx;
  }
  return xs;
}

// No two steps on a side may sit on top of each other.
function sideIsClear(xs, ys, peakY) {
  const pts = xs.map((x, i) => [x, ys[i], PLATFORM_W]).concat([[PEAK_X, peakY, PEAK_W]]);
  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 2; j < pts.length; j++) {
      const minDx = (pts[i][2] + pts[j][2]) / 2 + 30;
      if (Math.abs(pts[i][0] - pts[j][0]) < minDx && Math.abs(pts[i][1] - pts[j][1]) < 70) return false;
    }
  }
  return true;
}

// One side whose top step ends a fair jump below peakY (or sets peakY if not given).
function crazySide(steps, peakY) {
  for (let attempt = 0; attempt < 400; attempt++) {
    const ys = crazyHeights(steps);
    const top = ys[steps - 1];
    const peak = peakY ?? top - rand(STEP_DY_MIN, STEP_DY_MAX);
    const gap = top - peak;
    if (gap < STEP_DY_MIN - 10 || gap > STEP_DY_MAX) continue;
    const xs = crazyXs(steps);
    if (sideIsClear(xs, ys, peak)) return { xs, ys, peakY: peak };
  }
  return null;
}

function pickRandom(count, from) {
  const pool = [...Array(from).keys()];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = randInt(0, i);
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return new Set(pool.slice(0, count));
}

function crazyLayout(yogurtsPerSide) {
  const base = yogurtsPerSide * 2;
  for (let attempt = 0; attempt < 50; attempt++) {
    const leftSide = crazySide(Math.max(yogurtsPerSide + 1, base + randInt(-1, 1)));
    if (!leftSide) continue;
    const rightSide = crazySide(Math.max(yogurtsPerSide + 1, base + randInt(-2, 2)), leftSide.peakY);
    if (!rightSide) continue;
    return {
      peakY: leftSide.peakY,
      left: { xs: leftSide.xs, ys: leftSide.ys, yogurtSteps: pickRandom(yogurtsPerSide, leftSide.xs.length) },
      right: { xs: rightSide.xs.map((x) => WORLD_W - x), ys: rightSide.ys, yogurtSteps: pickRandom(yogurtsPerSide, rightSide.xs.length) },
    };
  }
  return null; // falls back to the classic layout
}

function classicLayout(yogurtsPerSide) {
  const steps = yogurtsPerSide * 2; // yogurt, empty, yogurt, empty...
  const { xs, ys, peakY } = generateSide(steps);
  const everyOther = new Set(xs.map((_, i) => i).filter((i) => i % 2 === 0));
  return {
    peakY,
    left: { xs, ys, yogurtSteps: everyOther },
    right: { xs: xs.map((x) => WORLD_W - x), ys, yogurtSteps: everyOther },
  };
}

function generateLevel(levelNumber) {
  const yogurtsPerSide = yogurtsForLevel(levelNumber);
  const layout = (CRAZY_LEVELS && crazyLayout(yogurtsPerSide)) || classicLayout(yogurtsPerSide);
  const peakY = layout.peakY;

  const left = layout.left.xs.map((x, i) => makePlatform(x, layout.left.ys[i], PLATFORM_W, "step"));
  const right = layout.right.xs.map((x, i) => makePlatform(x, layout.right.ys[i], PLATFORM_W, "step"));
  const peak = makePlatform(PEAK_X, peakY, PEAK_W, "peak");

  // Walking order: left ground -> up the left side -> peak -> down the right side.
  const chain = [...left, peak, ...right.slice().reverse()];
  chain.forEach((p, i) => (p.chainIndex = i));

  const yogurts = [];
  [[left, layout.left], [right, layout.right]].forEach(([side, info], sideIndex) => {
    side.forEach((p, i) => {
      if (info.yogurtSteps.has(i)) yogurts.push({ x: p.x, bottom: p.top, platform: p, side: sideIndex, taken: false });
    });
  });

  const ground = [];
  for (let x = -40; x <= WORLD_W + 40; x += 80) ground.push([x, jitter(4)]);
  const tufts = [];
  for (let x = 30; x < WORLD_W; x += rand(60, 130)) tufts.push(x);

  return {
    number: levelNumber,
    yogurtsPerSide,
    platforms: chain,
    chain,
    peak,
    peakY,
    yogurts,
    ground,
    tufts,
  };
}
