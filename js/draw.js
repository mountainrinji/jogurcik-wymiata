// Canvas drawing in a "ballpoint pen on graph paper" style.

let penWidth = 3; // world units, recalculated every frame so the pen stays ~constant on screen

function pen(ctx, color = COLORS.pen, scale = 1) {
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = penWidth * scale;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
}

function drawGround(ctx, level) {
  pen(ctx);
  ctx.beginPath();
  level.ground.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.stroke();

  pen(ctx, COLORS.pen, 0.7);
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  for (const x of level.tufts) {
    ctx.moveTo(x, 2); ctx.lineTo(x + 4, -10);
    ctx.moveTo(x + 6, 2); ctx.lineTo(x + 8, -14);
    ctx.moveTo(x + 12, 2); ctx.lineTo(x + 10, -9);
  }
  ctx.stroke();
}

function drawPlatform(ctx, p) {
  pen(ctx);
  ctx.beginPath();
  p.corners.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.stroke();

  pen(ctx, COLORS.pen, 0.65);
  ctx.globalAlpha = 0.45;
  ctx.beginPath();
  const bottom = p.top + p.h;
  for (const x of p.hatch) {
    ctx.moveTo(x, bottom - 3);
    ctx.lineTo(x + 8, p.top + 3);
  }
  ctx.stroke();
}

function drawYogurt(ctx, y, time) {
  const bob = Math.sin(time * 3 + y.x) * 2;
  const x = y.x;
  const b = y.bottom - 2 + bob;
  pen(ctx, COLORS.pen, 0.75);
  ctx.beginPath();
  ctx.moveTo(x - 10, b);
  ctx.lineTo(x - 10, b - 30);
  ctx.quadraticCurveTo(x - 10, b - 40, x - 4, b - 43);
  ctx.lineTo(x - 4, b - 51);
  ctx.lineTo(x + 4, b - 51);
  ctx.lineTo(x + 4, b - 43);
  ctx.quadraticCurveTo(x + 10, b - 40, x + 10, b - 30);
  ctx.lineTo(x + 10, b);
  ctx.closePath();
  ctx.stroke();

  ctx.font = `18px ${FONT}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText("1L", x + 14, b - 20);
}

function drawHealthBar(ctx, player) {
  const w = 54;
  const h = 9;
  const left = player.x - w / 2;
  const top = player.y - PLAYER_H - 26;
  const filled = (w * player.hp) / HP_MAX;

  pen(ctx, player.color, 0.6);
  ctx.strokeRect(left, top, w, h);

  // Hatched fill, like shading with a pen
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, top, filled, h);
  ctx.clip();
  ctx.beginPath();
  for (let x = left - h; x < left + filled + h; x += 4) {
    ctx.moveTo(x, top + h);
    ctx.lineTo(x + h, top);
  }
  ctx.stroke();
  ctx.restore();
}

function drawWeapon(ctx, player, handX, handY) {
  const f = player.facing;
  const swing = player.attackAnim > 0 ? 1 - player.attackAnim / 0.18 : 1;
  pen(ctx, player.color);

  if (player.weapon === "sword" || player.weapon === "bigSword") {
    const len = player.weapon === "bigSword" ? 46 : 34;
    // Swing from overhead to forward.
    const angle = player.attackAnim > 0 ? -1.4 + swing * 1.4 : -0.5;
    const ex = handX + f * Math.cos(angle) * len;
    const ey = handY + Math.sin(angle) * len;
    ctx.beginPath();
    ctx.moveTo(handX, handY);
    ctx.lineTo(ex, ey);
    const gx = Math.sin(angle) * 7;
    const gy = Math.cos(angle) * 7;
    const hx = handX + f * Math.cos(angle) * 8;
    const hy = handY + Math.sin(angle) * 8;
    ctx.moveTo(hx - f * gx, hy + gy);
    ctx.lineTo(hx + f * gx, hy - gy);
    ctx.stroke();
    if (player.weapon === "bigSword") {
      pen(ctx, COLORS.red, 0.6);
      ctx.beginPath();
      ctx.moveTo(ex + f * 6, ey - 4); ctx.lineTo(ex + f * 6, ey + 4);
      ctx.moveTo(ex + f * 2, ey); ctx.lineTo(ex + f * 10, ey);
      ctx.stroke();
    }
  } else if (player.weapon === "bow") {
    const a = (player.aim * Math.PI) / 180;
    const dx = f * Math.cos(a);
    const dy = -Math.sin(a);
    // Bow arc perpendicular to the aim direction.
    const px = -dy;
    const py = dx;
    const r = 22;
    ctx.beginPath();
    ctx.moveTo(handX + px * r, handY + py * r);
    ctx.quadraticCurveTo(handX + dx * 18, handY + dy * 18, handX - px * r, handY - py * r);
    ctx.stroke();
    pen(ctx, player.color, 0.5);
    const pull = player.cooldown > 0 ? 0 : 6;
    ctx.beginPath();
    ctx.moveTo(handX + px * r, handY + py * r);
    ctx.lineTo(handX - dx * pull, handY - dy * pull);
    ctx.lineTo(handX - px * r, handY - py * r);
    ctx.stroke();

    // Aim line
    pen(ctx, player.color, 0.6);
    ctx.globalAlpha = 0.45;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.moveTo(handX + dx * 26, handY + dy * 26);
    ctx.lineTo(handX + dx * 140, handY + dy * 140);
    ctx.stroke();
  }
}

function drawPlayer(ctx, player) {
  if (player.invuln > 0 && Math.floor(player.invuln * 20) % 2 === 0) return;

  const x = player.x;
  const feet = player.y;
  const f = player.facing;
  const headY = feet - PLAYER_H + 12;
  const hip = feet - 30;
  const shoulder = headY + 24;

  pen(ctx, player.color);
  ctx.beginPath();
  ctx.arc(x, headY, 12, 0, Math.PI * 2);
  ctx.stroke();

  if (player.webShots > 0) {
    // Spiderman mask: web lines across the head and big white-ish eyes
    pen(ctx, COLORS.red, 0.5);
    ctx.beginPath();
    ctx.moveTo(x - 12, headY); ctx.lineTo(x + 12, headY);
    ctx.moveTo(x, headY - 12); ctx.lineTo(x, headY + 12);
    ctx.moveTo(x - 8, headY - 8); ctx.lineTo(x + 8, headY + 8);
    ctx.moveTo(x + 8, headY - 8); ctx.lineTo(x - 8, headY + 8);
    ctx.arc(x, headY, 6, 0, Math.PI * 2);
    ctx.stroke();
    pen(ctx, player.color);
    ctx.beginPath();
    ctx.ellipse(x + f * 5, headY - 3, 3.5, 2.2, f * 0.4, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // eye, so you can see where they look
    ctx.beginPath();
    ctx.arc(x + f * 5, headY - 2, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.beginPath();
  ctx.moveTo(x, headY + 12);
  ctx.lineTo(x, hip);

  // legs
  if (!player.standing) {
    ctx.moveTo(x, hip); ctx.lineTo(x - 12, feet - 8);
    ctx.moveTo(x, hip); ctx.lineTo(x + 10, feet - 14);
  } else {
    const s = Math.sin(player.walkPhase) * 12;
    ctx.moveTo(x, hip); ctx.lineTo(x - 10 + s, feet);
    ctx.moveTo(x, hip); ctx.lineTo(x + 10 - s, feet);
  }

  // back arm
  ctx.moveTo(x, shoulder);
  ctx.lineTo(x - f * 14, shoulder + 14);

  // front arm (punches forward when attacking with fists)
  let handX = x + f * 16;
  let handY = shoulder + 12;
  if (player.weapon === "fists" && player.attackAnim > 0) {
    handX = x + f * 30;
    handY = shoulder + 2;
  }
  if (player.weapon === "bow") {
    const a = (player.aim * Math.PI) / 180;
    handX = x + f * Math.cos(a) * 18;
    handY = shoulder + 4 - Math.sin(a) * 18;
  }
  ctx.moveTo(x, shoulder);
  ctx.lineTo(handX, handY);
  ctx.stroke();

  if (player.weapon === "fists") {
    ctx.beginPath();
    ctx.arc(handX, handY, player.attackAnim > 0 ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    drawWeapon(ctx, player, handX, handY);
  }

  if (player.shield) {
    pen(ctx, player.color, 0.7);
    const sx = x - f * 12;
    const sy = shoulder + 6;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 10);
    ctx.lineTo(sx + 8, sy - 7);
    ctx.quadraticCurveTo(sx + 8, sy + 6, sx, sy + 11);
    ctx.quadraticCurveTo(sx - 8, sy + 6, sx - 8, sy - 7);
    ctx.closePath();
    ctx.stroke();
  }

  if (player.stuck > 0) drawWebNet(ctx, x, feet - PLAYER_H / 2, 46, COLORS.penLight);

  drawHealthBar(ctx, player);
}

// A spider web: spokes plus a few wobbly rings.
function drawWebNet(ctx, cx, cy, r, color) {
  pen(ctx, color, 0.55);
  ctx.beginPath();
  const spokes = 8;
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2 + 0.2;
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 1.2);
  }
  for (const k of [0.35, 0.65, 0.95]) {
    for (let i = 0; i <= spokes; i++) {
      const a = (i / spokes) * Math.PI * 2 + 0.2;
      const px = cx + Math.cos(a) * r * k;
      const py = cy + Math.sin(a) * r * k * 1.2;
      if (i === 0) ctx.moveTo(px, py);
      else {
        const mid = a - Math.PI / spokes;
        ctx.quadraticCurveTo(cx + Math.cos(mid) * r * k * 0.8, cy + Math.sin(mid) * r * k * 0.96, px, py);
      }
    }
  }
  ctx.stroke();
}

function drawWebShot(ctx, w, time) {
  pen(ctx, COLORS.penLight, 0.45);
  ctx.beginPath();
  ctx.moveTo(w.fromX, w.fromY);
  ctx.lineTo(w.x, w.y);
  ctx.stroke();
  ctx.save();
  ctx.translate(w.x, w.y);
  ctx.rotate(time * 8);
  drawWebNet(ctx, 0, 0, 14, w.color);
  ctx.restore();
}

function drawArrow(ctx, a) {
  const len = 30;
  const speed = Math.hypot(a.vx, a.vy) || 1;
  const dx = a.vx / speed;
  const dy = a.vy / speed;
  pen(ctx, a.color, 0.8);
  ctx.beginPath();
  ctx.moveTo(a.x - dx * len, a.y - dy * len);
  ctx.lineTo(a.x, a.y);
  // head
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(a.x - dx * 8 - dy * 5, a.y - dy * 8 + dx * 5);
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(a.x - dx * 8 + dy * 5, a.y - dy * 8 - dx * 5);
  // feathers
  const tx = a.x - dx * len;
  const ty = a.y - dy * len;
  ctx.moveTo(tx, ty);
  ctx.lineTo(tx - dx * 6 - dy * 5, ty - dy * 6 + dx * 5);
  ctx.moveTo(tx, ty);
  ctx.lineTo(tx - dx * 6 + dy * 5, ty - dy * 6 - dx * 5);
  ctx.stroke();
}

function drawPop(ctx, pop) {
  ctx.globalAlpha = clamp(pop.t / 0.4, 0, 1);
  ctx.fillStyle = pop.color;
  ctx.font = `${pop.size || 24}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(pop.text, pop.x, pop.y);
  ctx.globalAlpha = 1;
}
