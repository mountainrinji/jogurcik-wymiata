// Game loop and flow: menu -> rounds -> shop -> next round ... -> game over.

const CONTROLS = [
  { left: "KeyA", right: "KeyD", jump: "KeyW", aimUp: "Digit1", aimDown: "Digit2", attack: "ShiftLeft", web: "KeyE" },
  { left: "ArrowLeft", right: "ArrowRight", jump: "ArrowUp", aimUp: "Semicolon", aimDown: "Period", attack: "Space", web: "Enter" },
];

const GAME_KEYS = new Set(CONTROLS.flatMap((c) => Object.values(c)));

const keys = new Set();

window.addEventListener("keydown", (e) => {
  if (GAME_KEYS.has(e.code)) e.preventDefault();
  keys.add(e.code);
  onKeyDown(e);
});
window.addEventListener("keyup", (e) => keys.delete(e.code));
window.addEventListener("blur", () => keys.clear());

function humanIntent(controls) {
  const intent = {};
  for (const [action, code] of Object.entries(controls)) intent[action] = keys.has(code);
  return intent;
}

const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

const game = {
  state: "menu", // menu | intro | play | roundEnd | shop | over
  mode: "cpu",
  players: [],
  level: null,
  stateTime: 0,
  arrows: [],
  webs: [],
  pops: [],
  shopQueue: [],
  timer: ROUND_SECONDS,
  time: 0,
  aiNote: "",
  difficulty: clamp(Math.round(Number(localStorage.getItem("jw-difficulty")) || 1), 1, 3),
};

function setDifficulty(d) {
  game.difficulty = d;
  localStorage.setItem("jw-difficulty", String(d));
  updateDifficultyUi();
}

// ---------- Flow ----------

function goMenu() {
  game.state = "menu";
  hideBanner();
  showScreen("menu");
}

function startGame(mode) {
  game.mode = mode;
  game.players = [
    new Player({ id: 0, name: t("name.p1"), color: COLORS.pen, side: -1, isAI: false }),
    new Player({ id: 1, name: t(mode === "cpu" ? "name.cpu" : "name.p2"), color: COLORS.red, side: 1, isAI: mode === "cpu" }),
  ];
  game.aiNote = "";
  startLevel(1);
}

function startLevel(number) {
  game.level = generateLevel(number);
  game.players.forEach((p) => p.resetForRound());
  game.arrows = [];
  game.webs = [];
  game.pops = [];
  game.timer = ROUND_SECONDS;
  resetTouch();
  const ai = game.players.find((p) => p.isAI);
  if (ai) {
    ai.skill = AI_DIFFICULTIES[game.difficulty];
    ai.speedFactor = aiSpeedForLevel(number, ai.skill);
  }
  setState("intro");
  const n = game.level.yogurtsPerSide;
  showBanner(t("banner.level", number), game.aiNote || t("banner.perSide", n));
  lastHud = { p1: "", p2: "" };
  showScreen("game");
  resizeCanvas();
}

function setState(state) {
  game.state = state;
  game.stateTime = 0;
}

function endRound(text = t("banner.timeUp")) {
  setState("roundEnd");
  game.players.forEach((p) => {
    p.shield = false;
    p.webShots = 0;
  });
  showBanner(text, t("banner.shopSoon"));
}

function loseLife(player) {
  player.lives -= 1;
  if (player.lives === 0) gameOver(player);
  else endRound(t("banner.lostHeart", player.name));
}

function openShop() {
  game.shopQueue = game.players.filter((p) => !p.isAI);
  setState("shop");
  showNextShop();
}

function showNextShop() {
  const player = game.shopQueue.shift();
  if (!player) {
    const ai = game.players.find((p) => p.isAI);
    game.aiNote = "";
    if (ai) {
      const bought = aiShop(ai);
      game.aiNote = bought.length ? t("banner.cpuBought", bought.join(", ")) : t("banner.cpuNothing");
    }
    startLevel(game.level.number + 1);
    return;
  }
  const hint = game.mode === "cpu" ? `${t("shop.hint")} · ${t("shop.hintCpu")}` : t("shop.hint");
  renderShop(player, hint);
  showScreen("shop");
}

function gameOver(loser) {
  const winner = game.players.find((p) => p !== loser);
  setState("over");
  hideBanner();
  const title = document.getElementById("over-title");
  title.textContent = t("over.wins", winner.name);
  title.className = winner.side > 0 ? "p2" : "";
  document.getElementById("over-text").textContent = t("over.reached", game.level.number);
  setTimeout(() => showScreen("over"), 900);
}

function onKeyDown(e) {
  if (e.code === "Escape" && ["intro", "play", "roundEnd"].includes(game.state)) goMenu();
}

// ---------- Buttons ----------

document.addEventListener("click", (e) => {
  const langBtn = e.target.closest("[data-lang]");
  if (langBtn) {
    langBtn.blur();
    setLanguage(langBtn.dataset.lang);
    return;
  }
  const diffBtn = e.target.closest("[data-difficulty]");
  if (diffBtn) {
    diffBtn.blur();
    setDifficulty(Number(diffBtn.dataset.difficulty));
    return;
  }
  const btn = e.target.closest("[data-action]");
  if (!btn) return;
  btn.blur();
  switch (btn.dataset.action) {
    case "play-cpu": startGame("cpu"); break;
    case "play-2p": startGame("2p"); break;
    case "howto": showScreen("howto"); break;
    case "menu": goMenu(); break;
    case "shop-next": showNextShop(); break;
    case "again": startGame(game.mode); break;
  }
});

// ---------- Simulation ----------

function addPop(x, y, text, color, size) {
  game.pops.push({ x, y, text, color, size, t: 1.1 });
}

function hit(attacker, target, damage) {
  if (target.invuln > 0 || game.state !== "play") return;
  // A webbed player stays glued in place (no knockback) until the web wears off.
  if (target.stuck === 0) {
    const dir = Math.sign(target.x - attacker.x) || attacker.facing;
    target.vx = dir * 380;
    target.vy = -280;
    target.standing = null;
    target.stun = 0.22;
  }
  target.invuln = 0.35;

  const dealt = target.shield ? damage * (1 - SHIELD_REDUCTION) : damage;
  target.hp = Math.max(0, target.hp - dealt);
  const label = attacker.weaponInfo.damageLabel;
  const text = target.shield ? `−${label} ${t("pop.shield")}` : `−${label}`;
  addPop(target.x, target.y - PLAYER_H - 40, text, target.color, 26);
  if (target.hp === 0) loseLife(target);
}

function attack(player, opp) {
  const w = player.weaponInfo;
  if (w.ranged) {
    const a = (player.aim * Math.PI) / 180;
    game.arrows.push({
      x: player.handX,
      y: player.handY,
      vx: player.facing * Math.cos(a) * ARROW_SPEED,
      vy: -Math.sin(a) * ARROW_SPEED,
      owner: player,
      damage: w.damage,
      color: player.color,
    });
    return;
  }
  const dx = opp.x - player.x;
  const inFront = Math.sign(dx) === player.facing || Math.abs(dx) < 12;
  const dy = Math.abs(opp.y - player.y);
  if (inFront && Math.abs(dx) <= w.range && dy < 60) hit(player, opp, w.damage);
}

function shootWeb(player, opp) {
  game.webs.push({ x: player.handX, y: player.handY, fromX: player.handX, fromY: player.handY, owner: player, target: opp, color: player.color });
}

// Webs fly straight at the target's chest, so they always hit.
function updateWebs(dt) {
  for (const w of game.webs) {
    const tx = w.target.x;
    const ty = w.target.y - PLAYER_H / 2;
    const d = Math.hypot(tx - w.x, ty - w.y);
    const move = WEB_SPEED * dt;
    if (d <= move + 20) {
      w.done = true;
      w.target.stuck = WEB_STICK_SECONDS;
      w.target.vx = 0;
      addPop(w.target.x, w.target.y - PLAYER_H - 40, t("pop.stuck"), w.color, 26);
      continue;
    }
    w.x += ((tx - w.x) / d) * move;
    w.y += ((ty - w.y) / d) * move;
    w.fromX = w.owner.handX;
    w.fromY = w.owner.handY;
  }
  game.webs = game.webs.filter((w) => !w.done);
}

function step(dt) {
  const [p1, p2] = game.players;
  // Alone against the computer you play with the arrow-key set.
  const p1Intent = humanIntent(p2.isAI ? CONTROLS[1] : CONTROLS[0]);
  for (const [action, on] of Object.entries(touchIntent(p1))) p1Intent[action] ||= on;
  const intents = [
    p1Intent,
    p2.isAI ? aiIntent(p2, p1, game.level, dt) : humanIntent(CONTROLS[1]),
  ];

  game.players.forEach((p, i) => {
    const opp = game.players[1 - i];
    const events = p.update(dt, intents[i], game.level);
    if (events.includes("attack")) attack(p, opp);
    if (events.includes("web")) shootWeb(p, opp);
    if (events.includes("fell")) {
      if (p.yogurts > 0) {
        p.yogurts -= 1;
        addPop(p.x, p.y - PLAYER_H - 40, t("pop.fell"), COLORS.red, 24);
      } else {
        addPop(p.x, p.y - PLAYER_H - 40, t("pop.oops"), COLORS.red, 24);
      }
    }

    for (const y of game.level.yogurts) {
      if (!y.taken && p.overlaps(y.x, y.bottom - 52, 22, 52)) {
        y.taken = true;
        p.yogurts += 1;
        addPop(y.x, y.bottom - 70, "+1", p.color, 30);
      }
    }
  });

  for (const a of game.arrows) {
    a.vy += ARROW_GRAVITY * dt;
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    const target = game.players.find((p) => p !== a.owner);
    if (!a.done && target.overlaps(a.x, a.y - 4, 8, 8)) {
      a.done = true;
      hit(a.owner, target, a.damage);
    }
    if (a.x < -100 || a.x > WORLD_W + 100 || a.y > 50) a.done = true;
  }
  game.arrows = game.arrows.filter((a) => !a.done);
  updateWebs(dt);
}

function update(dt) {
  game.time += dt;
  game.stateTime += dt;

  for (const pop of game.pops) {
    pop.t -= dt;
    pop.y -= 40 * dt;
  }
  game.pops = game.pops.filter((p) => p.t > 0);

  if (game.state === "intro" && game.stateTime > 1.6) {
    hideBanner();
    setState("play");
  } else if (game.state === "play") {
    // Small substeps keep landings on thin platforms reliable.
    const sub = Math.ceil(dt / (1 / 120));
    for (let i = 0; i < sub && game.state === "play"; i++) step(dt / sub);
    game.timer -= dt;
    if (game.state === "play" && game.timer <= 0) {
      game.timer = 0;
      endRound();
    }
  } else if (game.state === "roundEnd" && game.stateTime > 1.6) {
    hideBanner();
    openShop();
  }
}

// ---------- Rendering ----------

let hudHeight = 0;

function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(canvas.clientWidth * dpr);
  canvas.height = Math.round(canvas.clientHeight * dpr);
  const hud = document.querySelector(".hud");
  hudHeight = hud ? (hud.offsetHeight + 16) * dpr : 0;
}

function render() {
  const level = game.level;
  if (!level) return;
  const cw = canvas.width;
  const ch = canvas.height;
  const dpr = window.devicePixelRatio || 1;

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, cw, ch);

  // Fit the whole level (ground to peak) under the HUD.
  const contentTop = level.peakY - PLAYER_H - 50;
  const contentBottom = 40;
  const scale = Math.min(cw / WORLD_W, (ch - hudHeight) / (contentBottom - contentTop));
  const offsetX = (cw - WORLD_W * scale) / 2;
  const offsetY = ch - contentBottom * scale;
  ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  penWidth = (2.6 * dpr) / scale;

  drawGround(ctx, level);
  level.platforms.forEach((p) => drawPlatform(ctx, p));
  level.yogurts.forEach((y) => !y.taken && drawYogurt(ctx, y, game.time));
  game.arrows.forEach((a) => drawArrow(ctx, a));
  game.webs.forEach((w) => drawWebShot(ctx, w, game.time));
  game.players.forEach((p) => drawPlayer(ctx, p));
  game.pops.forEach((p) => drawPop(ctx, p));

  renderHud(game);
}

let lastTime = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (["intro", "play", "roundEnd"].includes(game.state)) {
    update(dt);
    render();
  } else if (game.state === "over") {
    render();
  }
  requestAnimationFrame(frame);
}

function onResize() {
  fitPage();
  if (game.level) resizeCanvas();
}
window.addEventListener("resize", onResize);
// iOS sometimes reports the new size a moment after turning the phone.
window.addEventListener("orientationchange", () => setTimeout(onResize, 300));

setupTouchControls();
fitPage();
applyLanguage();
requestAnimationFrame(frame);
