// Computer player. Walks the staircase chain node by node, collects yogurts,
// then goes after the opponent. Sometimes misjudges a jump on purpose.

const AI_JUMP_REACH = 200;
const AI_GROUND_JUMP_REACH = 90; // platforms can be jumped through from below
const GROUND_PENALTY = 4; // falling costs a yogurt, so the ground is a last resort
const AI_SPEED_PER_LEVEL = 0.1;

// Chosen in the menu. Speed must stay within 0.6..1.15: slower can't clear the widest
// gaps, faster sometimes gets stuck bouncing off the lowest step.
// mistake: chance to misjudge a jump · aimError: degrees, fresh for every arrow
// pause: seconds between attacks (divided by speed).
const AI_DIFFICULTIES = {
  1: { speedStart: 0.6,  speedMax: 1.1,  mistake: 0.12, aimError: 12, pause: [0.5, 1.1] },
  2: { speedStart: 0.75, speedMax: 1.15, mistake: 0.06, aimError: 7,  pause: [0.35, 0.8] },
  3: { speedStart: 0.9,  speedMax: 1.15, mistake: 0.02, aimError: 3,  pause: [0.2, 0.5] },
};

// Slow at first, faster every level.
function aiSpeedForLevel(level, skill) {
  return Math.min(skill.speedMax, skill.speedStart + AI_SPEED_PER_LEVEL * (level - 1));
}

function chainDistance(a, b, len) {
  if (a === b) return 0;
  const toGround = (i) => Math.min(i, len - 1 - i) + 1 + GROUND_PENALTY;
  const fromGround = (i) => Math.min(i, len - 1 - i) + 1;
  if (a === "G") return fromGround(b);
  if (b === "G") return toGround(a);
  return Math.min(Math.abs(a - b), toGround(a) + fromGround(b));
}

// Next node to step onto when walking from `a` to `b`.
function nextNode(a, b, len) {
  if (a === b) return b;
  if (a === "G") return b + 1 <= len - b ? 0 : len - 1;
  if (b === "G") return a < len / 2 ? (a === 0 ? "G" : a - 1) : (a === len - 1 ? "G" : a + 1);
  const direct = Math.abs(a - b);
  const viaGround = chainDistance(a, "G", len) + chainDistance("G", b, len);
  if (direct <= viaGround) return a + Math.sign(b - a);
  return nextNode(a, "G", len);
}

function aiIntent(ai, opp, level, dt) {
  const intent = {};
  const chain = level.chain;
  const len = chain.length;
  const weapon = ai.weaponInfo;
  const dxOpp = opp.x - ai.x;
  const dyOpp = (opp.y - PLAYER_H / 2) - (ai.y - PLAYER_H / 2);

  // Combat, with a short random pause between attacks so it isn't relentless
  ai.ai.attackWait = Math.max(0, (ai.ai.attackWait || 0) - dt);
  let wantsAttack = false;
  if (weapon.ranged) {
    if (Math.abs(dxOpp) < 900 && Math.abs(dxOpp) > 40) {
      if (ai.ai.aimError === undefined) ai.ai.aimError = rand(-ai.skill.aimError, ai.skill.aimError);
      const exact = (Math.atan2(-dyOpp, Math.abs(dxOpp)) * 180) / Math.PI + 4;
      const wanted = clamp(exact + ai.ai.aimError, -AIM_LIMIT, AIM_LIMIT);
      if (ai.aim < wanted - 3) intent.aimUp = true;
      if (ai.aim > wanted + 3) intent.aimDown = true;
      wantsAttack = Math.abs(ai.aim - wanted) < 6;
    }
  } else {
    wantsAttack = Math.abs(dxOpp) <= weapon.range && Math.abs(dyOpp) < 55;
  }
  if (wantsAttack && ai.ai.attackWait === 0 && ai.cooldown === 0) {
    intent.face = Math.sign(dxOpp) || ai.facing;
    intent.attack = true;
    ai.ai.attackWait = rand(...ai.skill.pause) / ai.speedFactor;
    ai.ai.aimError = undefined;
  }

  // Spiderman: web the opponent when they're close, every few seconds
  ai.ai.webWait = Math.max(0, (ai.ai.webWait ?? rand(1, 3)) - dt);
  if (ai.webShots > 0 && ai.ai.webWait === 0 && opp.stuck === 0 && Math.hypot(dxOpp, dyOpp) < 450) {
    intent.web = true;
    ai.ai.webWait = rand(3, 7) / ai.speedFactor;
  }

  // Choose where to go (re-planned a few times per second)
  ai.ai.think -= dt;
  if (ai.ai.think <= 0 || !ai.ai.plan) {
    ai.ai.think = 0.2;
    const here = ai.node;
    let best = null;
    let bestDist = Infinity;
    for (const y of level.yogurts) {
      if (y.taken) continue;
      const d = chainDistance(here, y.platform.chainIndex, len) + (y.side === 1 ? 0 : 0.5);
      if (d < bestDist) {
        bestDist = d;
        best = y;
      }
    }
    ai.ai.plan = best ? { node: best.platform.chainIndex, x: best.x } : { node: opp.node, x: opp.x, chase: true };
  }

  const plan = ai.ai.plan;
  if (plan.chase) plan.x = opp.x;

  // Airborne: steer toward the platform we jumped at
  if (!ai.standing) {
    const target = ai.ai.jumpTarget;
    if (target) intent.landOn = target;
    if (target && !(ai.ai.mistake && ai.vy > 0)) {
      const d = target.x - ai.x;
      if (d > 6) intent.right = true;
      if (d < -6) intent.left = true;
    }
    return intent;
  }

  ai.ai.jumpTarget = null;
  const here = ai.node;

  if (here === plan.node) {
    const d = plan.x - ai.x;
    if (d > 8) intent.right = true;
    if (d < -8) intent.left = true;
    return intent;
  }

  const next = nextNode(here, plan.node, len);

  if (next === "G") {
    // Step off the outer edge of the bottom platform.
    const outward = ai.x < PEAK_X ? -1 : 1;
    if (outward > 0) intent.right = true;
    else intent.left = true;
    return intent;
  }

  const p = chain[next];
  const d = p.x - ai.x;
  const reach = here === "G" ? AI_GROUND_JUMP_REACH : AI_JUMP_REACH;
  if (Math.abs(d) > reach) {
    if (d > 0) intent.right = true;
    else intent.left = true;
    return intent;
  }

  if (d > 0) intent.right = true;
  else intent.left = true;

  // Take off from the edge nearest the target, not from the middle.
  if (here !== "G") {
    const fromCenter = (ai.x - ai.standing.x) * Math.sign(d);
    if (fromCenter < ai.standing.w / 2 - 10 && Math.abs(d) > PLATFORM_W) return intent;
  }

  intent.jump = true;
  ai.ai.jumpTarget = p;
  ai.ai.mistake = Math.random() < ai.skill.mistake;
  return intent;
}
