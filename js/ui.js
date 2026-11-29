// DOM screens: menu, HUD, shop, game over.

const SCREENS = ["splash", "menu", "howto", "game", "shop", "over"];

function showScreen(id) {
  for (const s of SCREENS) document.getElementById(s).classList.toggle("hidden", s !== id);
}

function fitPage() {
  const margin = 24;
  const w = Math.min(window.innerWidth - margin * 2, ((window.innerHeight - margin * 2) * 16) / 9);
  document.documentElement.style.setProperty("--pw", `${Math.max(320, w)}px`);
}

function iconSvg(name) {
  return `<svg viewBox="0 0 72 72">${ICONS[name]}</svg>`;
}

const HEART_D = "M12 21 L4 13 C 0 9 3 3 8 4 C 10 4.5 11 6 12 7 C 13 6 14 4.5 16 4 C 21 3 24 9 20 13 Z";

function livesHtml(player) {
  let html = "";
  for (let i = 0; i < player.lives; i++) {
    html += `<svg class="heart" viewBox="0 0 24 24">
      <path d="${HEART_D}" fill="currentColor" />
      <path class="pen pen-thin" d="${HEART_D}" />
    </svg>`;
  }
  return html;
}

function healthBarHtml(player) {
  return `<span class="hud-bar"><span style="width:${(player.hp / HP_MAX) * 100}%"></span></span>`;
}

let lastHud = { p1: "", p2: "" };

function renderHudSide(el, player, key) {
  const w = player.weaponInfo;
  const extras = [];
  if (player.shield) extras.push("tarcza: ciosy −1/4");
  if (player.superJump) extras.push("super skok");

  const html = `
    <span class="hud-who">${player.name}</span>
    <span class="hud-hearts">${livesHtml(player)}</span>
    ${healthBarHtml(player)}
    <span class="hud-box">jogurciki: ${player.yogurts}</span>
    <span class="hud-box">${iconSvg(player.weapon)} ${w.name} <small>−${w.damageLabel} paska</small></span>
    ${extras.length ? `<span class="hud-extras">${extras.join(" · ")}</span>` : ""}
  `;
  if (html !== lastHud[key]) {
    el.innerHTML = html;
    lastHud[key] = html;
  }
}

function renderHud(game) {
  renderHudSide(document.getElementById("hud-p1"), game.players[0], "p1");
  renderHudSide(document.getElementById("hud-p2"), game.players[1], "p2");

  const t = Math.max(0, Math.ceil(game.timer));
  const timer = document.getElementById("hud-timer");
  timer.textContent = `00:${String(t).padStart(2, "0")}`;
  timer.classList.toggle("hurry", t <= 5);

  const n = game.level.yogurtsPerSide;
  document.getElementById("hud-level").textContent = `poziom ${game.level.number} · ${n} ${yogurtWord(n)}`;
}

function showBanner(text, small = "") {
  const el = document.getElementById("banner");
  el.innerHTML = small ? `${text}<small>${small}</small>` : text;
  el.classList.remove("hidden");
}

function hideBanner() {
  document.getElementById("banner").classList.add("hidden");
}

// Returns why an item can't be bought, or null if it can.
function shopBlockReason(player, item) {
  if (WEAPONS[item.id] && player.weapon === item.id) return "equipped";
  if (isOwnedWeapon(player, item)) return null;
  if (item.id === "superJump" && player.superJump) return "owned";
  if (item.id === "heart" && player.lives >= MAX_LIVES) return "max";
  if (item.id === "shield" && player.shield) return "owned";
  if (player.yogurts < item.price) return "money";
  return null;
}

function isOwnedWeapon(player, item) {
  return WEAPONS[item.id] && player.ownedWeapons.includes(item.id);
}

function buyItem(player, item) {
  if (shopBlockReason(player, item)) return false;
  if (isOwnedWeapon(player, item)) {
    player.weapon = item.id;
    return true;
  }
  player.yogurts -= item.price;
  if (WEAPONS[item.id]) {
    player.weapon = item.id;
    player.ownedWeapons.push(item.id);
  }
  else if (item.id === "shield") player.shield = true;
  else if (item.id === "heart") player.lives += 1;
  else if (item.id === "superJump") player.superJump = true;
  return true;
}

function renderShop(player, hint) {
  const wallet = document.getElementById("wallet");
  wallet.className = `wallet ${player.side > 0 ? "p2" : ""}`;
  wallet.innerHTML = `
    <span>kupuje: <b>${player.name}</b></span>
    <span class="big">jogurciki: ${player.yogurts}</span>
    <span class="now">teraz masz: ${player.weaponInfo.name}</span>
  `;

  const grid = document.getElementById("shop-grid");
  grid.innerHTML = "";
  for (const item of SHOP_ITEMS) {
    const reason = shopBlockReason(player, item);
    const swappable = !reason && isOwnedWeapon(player, item);
    const card = document.createElement("div");
    card.className = "item";
    if (reason === "owned" || reason === "equipped") card.classList.add("owned");
    if (reason === "money") card.classList.add("too-expensive");

    let label = "kup";
    if (reason === "owned") label = "masz ✓";
    if (reason === "equipped") label = "w ręce ✓";
    if (reason === "max") label = "max";
    if (swappable) label = "weź do ręki";

    const price = swappable || reason === "equipped" ? "kupione" : `${item.price} ${yogurtWord(item.price)}`;

    card.innerHTML = `
      ${iconSvg(item.icon)}
      <h2>${item.name}</h2>
      <span class="effect">${item.effect}</span>
      <div class="row">
        <span class="price">${price}</span>
        <button class="buy" ${reason ? "disabled" : ""}>${label}</button>
      </div>
    `;
    card.querySelector(".buy").addEventListener("click", () => {
      if (buyItem(player, item)) renderShop(player, hint);
    });
    grid.appendChild(card);
  }

  document.getElementById("shop-hint").textContent = hint;
}

// The computer spends its yogurts: best weapon first, then extras.
function aiShop(player) {
  const bought = [];
  const order = ["bow", "bigSword", "sword"];
  const rank = { fists: 0, sword: 1, bigSword: 2, bow: 3 };
  for (const id of order) {
    const item = SHOP_ITEMS.find((i) => i.id === id);
    if (rank[id] > rank[player.weapon] && buyItem(player, item)) {
      bought.push(item.name.toLowerCase());
      break;
    }
  }
  for (const id of ["superJump", "heart", "shield"]) {
    const item = SHOP_ITEMS.find((i) => i.id === id);
    if (player.yogurts - item.price >= 1 && buyItem(player, item)) bought.push(item.name.toLowerCase());
  }
  return bought;
}
