class Player {
  constructor({ id, name, color, side, isAI }) {
    this.id = id;
    this.name = name;
    this.color = color;
    this.side = side; // -1 = left, 1 = right
    this.isAI = isAI;

    this.lives = START_LIVES;
    this.yogurts = 0;
    this.weapon = "fists";
    this.ownedWeapons = ["fists"]; // bought once, can be swapped for free in the shop
    this.shield = false; // bought in the shop, lasts until the end of the next level
    this.superJump = false;
    this.webShots = 0; // Spiderman, bought in the shop for the next level only
    this.speedFactor = 1;

    this.resetForRound();
  }

  resetForRound() {
    this.hp = HP_MAX;
    this.lastPlatform = null;
    this.x = this.side < 0 ? 50 : WORLD_W - 50;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.facing = -this.side;
    this.aim = 15;
    this.standing = "ground";
    this.lastSurface = "ground";
    this.node = "G";
    this.cooldown = 0;
    this.invuln = 0;
    this.stun = 0;
    this.stuck = 0;
    this.webCooldown = 0;
    this.attackAnim = 0;
    this.walkPhase = 0;
    this.ai = { jumpTarget: null, mistake: false, think: 0, plan: null };
  }

  get weaponInfo() {
    return WEAPONS[this.weapon];
  }

  // Returns events that happened this step: "fell", "attack", "web".
  update(dt, intent, level) {
    const events = [];

    this.cooldown = Math.max(0, this.cooldown - dt);
    this.webCooldown = Math.max(0, this.webCooldown - dt);
    this.invuln = Math.max(0, this.invuln - dt);
    this.attackAnim = Math.max(0, this.attackAnim - dt);

    const dir = (intent.right ? 1 : 0) - (intent.left ? 1 : 0);

    if (this.stuck > 0) {
      this.stuck = Math.max(0, this.stuck - dt);
      this.vx = 0;
    } else if (this.stun > 0) {
      this.stun -= dt;
      this.vx *= Math.max(0, 1 - 3 * dt);
    } else {
      this.vx = dir * MOVE_SPEED * this.speedFactor;
      if (dir !== 0) this.facing = dir;
      if (intent.face) this.facing = intent.face;

      if (intent.aimUp) this.aim = Math.min(AIM_LIMIT, this.aim + AIM_SPEED * dt);
      if (intent.aimDown) this.aim = Math.max(-AIM_LIMIT, this.aim - AIM_SPEED * dt);

      if (intent.jump && this.standing) {
        this.vy = -(this.superJump ? SUPER_JUMP_V : JUMP_V);
        this.standing = null;
      }

      if (intent.attack && this.cooldown === 0) {
        this.cooldown = this.weaponInfo.cooldown;
        this.attackAnim = 0.18;
        events.push("attack");
      }

      if (intent.web && this.webShots > 0 && this.webCooldown === 0) {
        this.webShots -= 1;
        this.webCooldown = WEB_COOLDOWN;
        events.push("web");
      }
    }

    this.walkPhase = this.standing && this.vx !== 0 ? this.walkPhase + dt * 14 : 0;

    const wasStanding = this.standing;
    const prevY = this.y;
    this.vy += GRAVITY * dt;
    this.x = clamp(this.x + this.vx * dt, PLAYER_W / 2, WORLD_W - PLAYER_W / 2);
    this.y += this.vy * dt;
    this.standing = null;

    if (this.vy >= 0) {
      for (const p of level.platforms) {
        if (intent.landOn && p !== intent.landOn) continue;
        if (prevY <= p.top + 0.5 && this.y >= p.top && Math.abs(this.x - p.x) <= p.w / 2 + 6) {
          this.y = p.top;
          this.vy = 0;
          this.standing = p;
          break;
        }
      }
      if (!this.standing && this.y >= 0) {
        this.y = 0;
        this.vy = 0;
        this.standing = "ground";
      }
    }

    if (this.standing && !wasStanding && this.standing === "ground" && this.lastSurface === "platform") {
      // Stepping down from the lowest step on either side doesn't count as a fall.
      const i = this.lastPlatform.chainIndex;
      if (i !== 0 && i !== level.chain.length - 1) events.push("fell");
    }
    if (this.standing) {
      this.lastSurface = this.standing === "ground" ? "ground" : "platform";
      if (this.standing !== "ground") this.lastPlatform = this.standing;
      this.node = this.standing === "ground" ? "G" : this.standing.chainIndex;
    }

    return events;
  }

  // Body box for hits and pickups.
  overlaps(x, top, w, h) {
    return (
      Math.abs(this.x - x) < (PLAYER_W + w) / 2 &&
      this.y > top &&
      this.y - PLAYER_H < top + h
    );
  }

  get handX() {
    return this.x + this.facing * 16;
  }

  get handY() {
    return this.y - 50;
  }
}
