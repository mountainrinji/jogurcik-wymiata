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

function generateLevel(levelNumber) {
  const yogurtsPerSide = yogurtsForLevel(levelNumber);
  const steps = yogurtsPerSide * 2; // yogurt, empty, yogurt, empty...
  const { xs, ys, peakY } = generateSide(steps);

  const left = xs.map((x, i) => makePlatform(x, ys[i], PLATFORM_W, "step"));
  const right = xs.map((x, i) => makePlatform(WORLD_W - x, ys[i], PLATFORM_W, "step"));
  const peak = makePlatform(PEAK_X, peakY, PEAK_W, "peak");

  // Walking order: left ground -> up the left side -> peak -> down the right side.
  const chain = [...left, peak, ...right.slice().reverse()];
  chain.forEach((p, i) => (p.chainIndex = i));

  const yogurts = [];
  [left, right].forEach((side, sideIndex) => {
    side.forEach((p, i) => {
      if (i % 2 === 0) yogurts.push({ x: p.x, bottom: p.top, platform: p, side: sideIndex, taken: false });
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
