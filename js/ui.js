// DOM screens: menu, HUD, shop, game over.

const SCREENS = ["menu", "howto", "game", "shop", "over"];

function showScreen(id) {
  for (const s of SCREENS) document.getElementById(s).classList.toggle("hidden", s !== id);
}

function fitPage() {
  const margin = IS_TOUCH ? 0 : 24;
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
  if (player.shield) extras.push(t("hud.shield"));
  if (player.superJump) extras.push(t("hud.superJump"));
  if (player.webShots > 0) extras.push(t("hud.webs", player.webShots));
  if (player.stuck > 0) extras.push(t("hud.stuck"));

  const html = `
    <span class="hud-who">${player.name}</span>
    <span class="hud-hearts">${livesHtml(player)}</span>
    ${healthBarHtml(player)}
    <span class="hud-box">${t("hud.yogurts", player.yogurts)}</span>
    <span class="hud-box">${iconSvg(player.weapon)} ${t(`weapon.${player.weapon}`)} <small>${t("hud.damage", w.damageLabel)}</small></span>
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
  document.querySelector('[data-touch="web"]').classList.toggle("hidden", game.players[0].webShots === 0);

  const secs = Math.max(0, Math.ceil(game.timer));
  const timer = document.getElementById("hud-timer");
  timer.textContent = `00:${String(secs).padStart(2, "0")}`;
  timer.classList.toggle("hurry", secs <= 5);

  const n = game.level.yogurtsPerSide;
  document.getElementById("hud-level").textContent = t("hud.level", game.level.number, n);
}

function updateDifficultyUi() {
  document.querySelectorAll("[data-difficulty]").forEach((el) => {
    el.classList.toggle("active", Number(el.dataset.difficulty) === game.difficulty);
  });
  document.getElementById("difficulty-name").textContent = t(`difficulty.${game.difficulty}`);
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
  if (item.id === "spider" && player.webShots > 0) return "owned";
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
  else if (item.id === "spider") player.webShots = WEB_SHOTS;
  return true;
}

function renderShop(player, hint) {
  const wallet = document.getElementById("wallet");
  wallet.className = `wallet ${player.side > 0 ? "p2" : ""}`;
  wallet.innerHTML = `
    <span>${t("shop.buyer", player.name)}</span>
    <span class="big">${t("hud.yogurts", player.yogurts)}</span>
    <span class="now">${t("shop.holding", t(`weapon.${player.weapon}`))}</span>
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
    card.dataset.poor = t("shop.poor");

    let label = t("shop.buy");
    if (reason === "owned") label = t("shop.owned");
    if (reason === "equipped") label = t("shop.equipped");
    if (reason === "max") label = t("shop.max");
    if (swappable) label = t("shop.swap");

    const price = swappable || reason === "equipped" ? t("shop.bought") : `${item.price} ${yogurtWord(item.price)}`;

    card.innerHTML = `
      ${iconSvg(item.icon)}
      <h2>${t(`item.${item.id}`)}</h2>
      <span class="effect">${t(`effect.${item.id}`)}</span>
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
      bought.push(t(`item.${id}`).toLowerCase());
      break;
    }
  }
  // The beginner computer only sometimes splurges on Spiderman.
  const extras = ["superJump", "heart", "shield"];
  if (game.difficulty >= 2 || Math.random() < 0.5) extras.unshift("spider");
  for (const id of extras) {
    const item = SHOP_ITEMS.find((i) => i.id === id);
    if (player.yogurts - item.price >= 1 && buyItem(player, item)) bought.push(t(`item.${id}`).toLowerCase());
  }
  return bought;
}
