// Polish / English texts. The English version is deliberately goofy.

const STRINGS = {
  pl: {
    "menu.title1": "Jogurcik",
    "menu.title2": "Wymiata!",
    "menu.note": "zbieraj jogurciki · nie spadnij · <b>walcz na górze</b>",
    "menu.play": '<span class="arrow">→</span>GRAJ',
    "menu.play2p": "2 GRACZY",
    "menu.howto": "jak grać?",
    "menu.difficulty": "trudność:",
    "difficulty.1": "dla początkujących",
    "difficulty.2": "już coś umiem",
    "difficulty.3": "mistrz jogurcików",

    "howto.title": "Jak grać?",
    "howto.rules": `
      <li>Skacz po schodkach i zbieraj jogurciki 1L. Masz 45 sekund na rundę.</li>
      <li>Między schodkami są dziury. Jak spadniesz na ziemię, tracisz 1 jogurcik (z najniższego schodka można zejść bez kary).</li>
      <li>Ze szczytu możesz zejść na stronę przeciwnika i zabrać jego jogurciki.</li>
      <li>Na start bijesz piąstkami (1/24 paska zdrowia). Po każdej rundzie jest sklep.</li>
      <li>Pusty pasek zdrowia = tracisz serce i runda się kończy. Na start masz 5 serc — kto straci wszystkie, przegrywa.</li>`,
    "howto.p1": "GRACZ (lewy) · w trybie 2 graczy",
    "howto.p1move": "<kbd>W</kbd> skok · <kbd>A</kbd><kbd>D</kbd> chodzenie",
    "howto.p1aim": "<kbd>1</kbd> celuj w górę · <kbd>2</kbd> celuj w dół",
    "howto.p1attack": "<kbd>Lewy Shift</kbd> atak / strzał · <kbd>E</kbd> sieć Spidermana",
    "howto.p2": "GRACZ 2 (prawy) · i gra z komputerem",
    "howto.p2move": "<kbd>↑</kbd> skok · <kbd>←</kbd><kbd>→</kbd> chodzenie",
    "howto.p2aim": "<kbd>;</kbd> celuj w górę · <kbd>.</kbd> celuj w dół",
    "howto.p2attack": "<kbd>Spacja</kbd> atak / strzał · <kbd>Enter</kbd> sieć Spidermana",
    "howto.back": "← wróć",

    "howto.touch": `<div>
      <b>NA TELEFONIE</b>
      <span>🕸 sieć Spidermana (gdy go kupisz)</span>
      <span>◀ ▶ chodzenie · <kbd>skok</kbd> · <kbd>atak</kbd></span>
      <span>Łuk: przytrzymaj <kbd>atak</kbd>, przesuń palec w górę lub w dół, puść = strzał</span>
      <span>✕ — wyjście do menu</span>
    </div>`,
    "touch.jump": "skok",
    "touch.attack": "atak",
    "game.hint": "Esc — wyjście do menu",
    "shop.title": "Sklep",
    "shop.next": "dalej →",
    "over.again": "jeszcze raz",
    "over.menu": "menu",

    "music.on": "♪ muzyka: wł (M)",
    "music.off": "♪ muzyka: wył (M)",

    "name.p1": "GRACZ",
    "name.p2": "GRACZ 2",
    "name.cpu": "KOMPUTER",

    "weapon.fists": "piąstki",
    "weapon.sword": "miecz",
    "weapon.bigSword": "lepszy miecz",
    "weapon.bow": "łuk",

    "item.sword": "Miecz",
    "item.bigSword": "Lepszy miecz",
    "item.bow": "Łuk",
    "item.shield": "Tarcza",
    "item.heart": "Extra serce",
    "item.superJump": "Super skok",
    "effect.sword": "zabiera 1/12 paska",
    "effect.bigSword": "zabiera 1/6 paska",
    "effect.bow": "zabiera 1/4 paska",
    "effect.shield": "ciosy −1/4 na planszę",
    "effect.heart": "+1 życie",
    "effect.superJump": "skaczesz wyżej i dalej",
    "item.spider": "Spiderman",
    "effect.spider": "3 sieci · same trafiają · klej na 3 s",
    "hud.webs": (n) => `spiderman: ${n} ${n === 1 ? "sieć" : "sieci"}`,
    "hud.stuck": "przyklejony!",
    "pop.stuck": "przyklejony!",

    "hud.shield": "tarcza: ciosy −1/4",
    "hud.superJump": "super skok",
    "hud.yogurts": (n) => `jogurciki: ${n}`,
    "hud.damage": (label) => `−${label} paska`,
    "hud.level": (level, n) => `poziom ${level} · ${n} ${yogurtWord(n)}`,

    "shop.buyer": (name) => `kupuje: <b>${name}</b>`,
    "shop.holding": (weapon) => `teraz masz: ${weapon}`,
    "shop.poor": "za mało jogurcików",
    "shop.buy": "kup",
    "shop.owned": "masz ✓",
    "shop.equipped": "w ręce ✓",
    "shop.max": "max",
    "shop.swap": "weź do ręki",
    "shop.bought": "kupione",
    "shop.hint": "kupione bronie zostają — możesz je zmieniać za darmo",
    "shop.hintCpu": "komputer kupuje sam",

    "banner.level": (n) => `poziom ${n}`,
    "banner.perSide": (n) => `${n} ${yogurtWord(n)} na stronę`,
    "banner.cpuBought": (list) => `komputer kupił: ${list}`,
    "banner.cpuNothing": "komputer nic nie kupił",
    "banner.timeUp": "koniec czasu!",
    "banner.shopSoon": "zaraz sklep",
    "banner.lostHeart": (name) => `${name} traci serce!`,

    "over.wins": (name) => `Wygrywa ${name}!`,
    "over.reached": (n) => `dotarliście do poziomu ${n}`,

    "pop.shield": "(tarcza)",
    "pop.fell": "−1 jogurcik",
    "pop.oops": "ups!",
  },

  en: {
    "menu.title1": "Yogurt",
    "menu.title2": "Rocks!",
    "menu.note": "grab the yogurts · don't faceplant · <b>brawl at the top</b>",
    "menu.play": '<span class="arrow">→</span>PLAY',
    "menu.play2p": "2 PLAYERS",
    "menu.howto": "how do I even?",
    "menu.difficulty": "difficulty:",
    "difficulty.1": "total newbie",
    "difficulty.2": "kinda good",
    "difficulty.3": "yogurt legend",

    "howto.title": "How do I even?",
    "howto.rules": `
      <li>Hop up the steps and grab the 1L yogurts. You've got 45 seconds per round. Tick tock.</li>
      <li>There are holes between the steps. Fall to the ground and you drop 1 yogurt (stepping off the lowest step is free, we're not monsters).</li>
      <li>From the top you can sneak down the other side and steal your opponent's yogurts. Rude, but totally legal.</li>
      <li>You start with bare fists (1/24 of the health bar). Weak, but adorable. There's a shop after every round.</li>
      <li>Empty health bar = you lose a heart and the round ends. You start with 5 hearts — lose them all and it's game over, buddy.</li>`,
    "howto.p1": "PLAYER (left) · in 2-player mode",
    "howto.p1move": "<kbd>W</kbd> jump · <kbd>A</kbd><kbd>D</kbd> walk",
    "howto.p1aim": "<kbd>1</kbd> aim up · <kbd>2</kbd> aim down",
    "howto.p1attack": "<kbd>Left Shift</kbd> bonk / shoot · <kbd>E</kbd> Spidey web",
    "howto.p2": "PLAYER 2 (right) · also you vs. the computer",
    "howto.p2move": "<kbd>↑</kbd> jump · <kbd>←</kbd><kbd>→</kbd> walk",
    "howto.p2aim": "<kbd>;</kbd> aim up · <kbd>.</kbd> aim down",
    "howto.p2attack": "<kbd>Space</kbd> bonk / shoot · <kbd>Enter</kbd> Spidey web",
    "howto.back": "← got it",

    "howto.touch": `<div>
      <b>ON A PHONE</b>
      <span>🕸 Spidey web (once you buy it)</span>
      <span>◀ ▶ walk · <kbd>jump</kbd> · <kbd>bonk</kbd></span>
      <span>Bow: hold <kbd>bonk</kbd>, slide your finger up or down, let go = pew!</span>
      <span>✕ — run away to the menu</span>
    </div>`,
    "touch.jump": "jump",
    "touch.attack": "bonk",
    "game.hint": "Esc — run away to the menu",
    "shop.title": "Shop",
    "shop.next": "let's go →",
    "over.again": "one more time!",
    "over.menu": "menu",

    "music.on": "♪ music: on (M)",
    "music.off": "♪ music: off (M)",

    "name.p1": "PLAYER",
    "name.p2": "PLAYER 2",
    "name.cpu": "ROBOT",

    "weapon.fists": "tiny fists",
    "weapon.sword": "sword",
    "weapon.bigSword": "fancy sword",
    "weapon.bow": "bow",

    "item.sword": "Sword",
    "item.bigSword": "Fancy Sword",
    "item.bow": "Bow",
    "item.shield": "Shield",
    "item.heart": "Extra Heart",
    "item.superJump": "Super Boing",
    "effect.sword": "takes 1/12 of the bar",
    "effect.bigSword": "takes 1/6 of the bar · extra shiny",
    "effect.bow": "takes 1/4 of the bar · pew pew",
    "effect.shield": "hits −1/4 for a whole level",
    "effect.heart": "+1 life, because why not",
    "effect.superJump": "jump higher and farther. boing!",
    "item.spider": "Spiderman",
    "effect.spider": "3 webs · never miss · 3 s of sticky",
    "hud.webs": (n) => `spiderman: ${n} ${n === 1 ? "web" : "webs"}`,
    "hud.stuck": "stuck!",
    "pop.stuck": "stuck! lol",

    "hud.shield": "shield: hits −1/4",
    "hud.superJump": "super boing",
    "hud.yogurts": (n) => `yogurts: ${n}`,
    "hud.damage": (label) => `−${label} bar`,
    "hud.level": (level, n) => `level ${level} · ${n} ${yogurtWord(n)}`,

    "shop.buyer": (name) => `shopping: <b>${name}</b>`,
    "shop.holding": (weapon) => `holding: ${weapon}`,
    "shop.poor": "too broke, sorry",
    "shop.buy": "buy",
    "shop.owned": "got it ✓",
    "shop.equipped": "in hand ✓",
    "shop.max": "maxed",
    "shop.swap": "grab it",
    "shop.bought": "yours",
    "shop.hint": "bought weapons are yours forever — swap them for free",
    "shop.hintCpu": "the robot shops by itself",

    "banner.level": (n) => `level ${n}`,
    "banner.perSide": (n) => `${n} ${yogurtWord(n)} per side`,
    "banner.cpuBought": (list) => `the robot bought: ${list}`,
    "banner.cpuNothing": "the robot bought nothing (cheapskate)",
    "banner.timeUp": "time's up!",
    "banner.shopSoon": "shopping time in a sec",
    "banner.lostHeart": (name) => `${name} loses a heart! ouch`,

    "over.wins": (name) => `${name} wins!`,
    "over.reached": (n) => `you made it to level ${n}. respect.`,

    "pop.shield": "(shield)",
    "pop.fell": "−1 yogurt",
    "pop.oops": "oops!",
  },
};

let lang = localStorage.getItem("jw-lang") === "en" ? "en" : "pl";

function t(key, ...args) {
  const value = STRINGS[lang][key];
  return typeof value === "function" ? value(...args) : value;
}

function yogurtWord(n) {
  if (lang === "en") return n === 1 ? "yogurt" : "yogurts";
  if (n === 1) return "jogurcik";
  const last = n % 10;
  const lastTwo = n % 100;
  if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return "jogurciki";
  return "jogurcików";
}

function applyLanguage() {
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    el.innerHTML = t(el.dataset.i18n);
  });
  document.querySelectorAll("[data-lang]").forEach((el) => {
    el.classList.toggle("active", el.dataset.lang === lang);
  });
  if (typeof updateMusicButton === "function") updateMusicButton();
  if (typeof game !== "undefined") updateDifficultyUi();
}

function setLanguage(next) {
  lang = next;
  localStorage.setItem("jw-lang", lang);
  applyLanguage();
}
