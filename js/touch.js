// On-screen buttons for phones and tablets. They drive the left player.
// With the bow: hold "attack", slide the finger up/down to aim, let go to shoot.

const IS_TOUCH = matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;
const TOUCH_AIM_PER_PX = 0.5; // degrees of aim per pixel of finger movement

const touch = { left: false, right: false, jump: false, attack: false, aiming: false, fireQueued: false };

function resetTouch() {
  for (const k of Object.keys(touch)) touch[k] = false;
  document.querySelectorAll("[data-touch]").forEach((b) => b.classList.remove("pressed"));
}

function touchIntent(player) {
  const intent = { left: touch.left, right: touch.right, jump: touch.jump, attack: touch.attack };
  if (touch.fireQueued && player.cooldown === 0) {
    intent.attack = true;
    touch.fireQueued = false;
  }
  return intent;
}

function setupTouchControls() {
  if (!IS_TOUCH) return;
  document.body.classList.add("touch");

  document.querySelectorAll("[data-touch]").forEach((btn) => {
    const action = btn.dataset.touch;
    let startPos = 0;
    let startAim = 0;
    // "Up" in the game is screen-right when the page is rotated.
    const upPos = (e) => (document.documentElement.classList.contains("rotated") ? e.clientX : -e.clientY);

    btn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      btn.setPointerCapture(e.pointerId);
      btn.classList.add("pressed");
      const player = game.players[0];
      if (action === "attack" && player && player.weaponInfo.ranged) {
        touch.aiming = true;
        startPos = upPos(e);
        startAim = player.aim;
      } else {
        touch[action] = true;
      }
    });

    btn.addEventListener("pointermove", (e) => {
      if (action !== "attack" || !touch.aiming) return;
      const player = game.players[0];
      player.aim = clamp(startAim + (upPos(e) - startPos) * TOUCH_AIM_PER_PX, -AIM_LIMIT, AIM_LIMIT);
    });

    const release = () => {
      btn.classList.remove("pressed");
      if (action === "attack" && touch.aiming) {
        touch.aiming = false;
        touch.fireQueued = true;
      } else {
        touch[action] = false;
      }
    };
    btn.addEventListener("pointerup", release);
    btn.addEventListener("pointercancel", release);
    btn.addEventListener("contextmenu", (e) => e.preventDefault());
  });

  // Full screen + landscape where the browser allows it (not on iPhone).
  const goFullscreen = () => {
    const root = document.documentElement;
    if (!document.fullscreenElement && root.requestFullscreen) {
      root.requestFullscreen().then(() => screen.orientation?.lock?.("landscape")).catch(() => {});
    }
  };
  window.addEventListener("pointerdown", goFullscreen, { once: true });
}
