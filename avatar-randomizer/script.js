/* =====================================================================
   AVATAR FORGE — script.js
   Layered SVG avatar randomizer. No external art assets: every shape
   is drawn with plain SVG primitives so the whole project is just
   HTML + CSS + JS.
   ===================================================================== */
"use strict";

/* ---------------------------------------------------------------------
   1. RNG UTILITIES  (seedable, so seeds are 100% reproducible)
   --------------------------------------------------------------------- */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hashStringToInt(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return (h >>> 0);
}
function randomSeedInt() {
  return Math.floor(Math.random() * 900000) + 100000; // 6-digit
}

/* ---------------------------------------------------------------------
   2. RARITY TIERS
   --------------------------------------------------------------------- */
const TIER_WEIGHTS = { common: 60, rare: 25, epic: 10, legendary: 4, mythic: 1 };
const TIER_RANK = { common: 0, rare: 1, epic: 2, legendary: 3, mythic: 4 };
const TIER_LABEL = { common: "Common", rare: "Rare", epic: "Epic", legendary: "Legendary", mythic: "Mythic" };

/* ---------------------------------------------------------------------
   3. SMALL SVG HELPERS
   --------------------------------------------------------------------- */
const gradId = (optId, uid) => `grad-${optId}-${uid}`;
function gradientDefs(option, uid) {
  if (!option.gradient) return "";
  const id = gradId(option.id, uid);
  const stops = option.gradient.stops.map(([off, col]) => `<stop offset="${off}" stop-color="${col}"/>`).join("");
  const tag = option.gradient.type === "radial" ? "radialGradient" : "linearGradient";
  const coords = option.gradient.type === "radial"
    ? `cx="50%" cy="45%" r="65%"`
    : `x1="0%" y1="0%" x2="100%" y2="100%"`;
  return `<${tag} id="${id}" ${coords}>${stops}</${tag}>`;
}
function fillOf(option, uid) {
  return option.gradient ? `url(#${gradId(option.id, uid)})` : option.hex;
}
function star(cx, cy, r, fill) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const ang = (Math.PI / 5) * i - Math.PI / 2;
    pts.push(`${cx + rad * Math.cos(ang)},${cy + rad * Math.sin(ang)}`);
  }
  return `<polygon points="${pts.join(" ")}" fill="${fill}"/>`;
}
function heart(cx, cy, s, fill) {
  return `<path transform="translate(${cx - s},${cy - s}) scale(${s / 10})"
    d="M10 17 C2 11 0 6 4 3 C7 1 10 3 10 5 C10 3 13 1 16 3 C20 6 18 11 10 17 Z" fill="${fill}"/>`;
}

/* ---------------------------------------------------------------------
   4. LAYER DEFINITIONS
   Each layer has: key, name, options[]
   Each option has: id, label, tier, tags[] (for presets), and either
   .hex / .gradient (color-only layers) or .render()/.render(fill) (shape layers)
   --------------------------------------------------------------------- */
const LAYERS = [
  {
    key: "background", name: "Background",
    options: [
      { id: "blush", label: "Blush", tier: "common", tags: ["cute"], hex: "#ffd9e6" },
      { id: "mint", label: "Mint", tier: "common", tags: ["cute", "pro"], hex: "#cdeee0" },
      { id: "sky", label: "Sky", tier: "common", tags: ["pro", "cool"], hex: "#cfe6ff" },
      { id: "lavender", label: "Lavender", tier: "common", tags: ["cute", "fantasy"], hex: "#e6ddff" },
      { id: "sand", label: "Sand", tier: "common", tags: ["pro"], hex: "#f1e5cd" },
      { id: "sunset", label: "Sunset", tier: "rare", tags: ["royal", "fantasy"], gradient: { type: "linear", stops: [[0, "#ff9a6b"], [1, "#ff5c8a"]] } },
      { id: "aurora", label: "Aurora", tier: "epic", tags: ["fantasy", "gamer"], gradient: { type: "linear", stops: [[0, "#23d5ab"], [0.5, "#7c5cff"], [1, "#4da3ff"]] } },
      { id: "starfield", label: "Starfield", tier: "legendary", tags: ["scifi"], gradient: { type: "radial", stops: [[0, "#241f45"], [1, "#0a0817"]] }, extra: (uid) => starsField(uid, "#ffffff") },
      { id: "void", label: "Void", tier: "mythic", tags: ["monster", "scifi"], gradient: { type: "radial", stops: [[0, "#1a0a24"], [1, "#000000"]] }, extra: (uid) => starsField(uid, "#ff5c8a") }
    ]
  },
  {
    key: "skin", name: "Skin Tone",
    options: [
      { id: "porcelain", label: "Porcelain", tier: "common", tags: [], hex: "#ffe0c7" },
      { id: "fair", label: "Fair", tier: "common", tags: [], hex: "#f6cba3" },
      { id: "tan", label: "Tan", tier: "common", tags: [], hex: "#dba36c" },
      { id: "olive", label: "Olive", tier: "common", tags: [], hex: "#c98f56" },
      { id: "bronze", label: "Bronze", tier: "common", tags: [], hex: "#a9703f" },
      { id: "deep", label: "Deep", tier: "common", tags: [], hex: "#7a4a2b" },
      { id: "ebony", label: "Ebony", tier: "common", tags: [], hex: "#4f2f1d" }
    ]
  },
  {
    key: "hair", name: "Hair Style",
    options: [
      { id: "bald", label: "Bald", tier: "common", tags: ["pro"], render: () => "" },
      { id: "buzz", label: "Buzz", tier: "common", tags: ["pro", "cool"], render: (c) => `<ellipse cx="150" cy="98" rx="92" ry="46" fill="${c}"/>` },
      { id: "sidepart", label: "Side Part", tier: "common", tags: ["pro"], render: (c) => `<path d="M58,110 Q70,55 150,58 Q230,55 242,110 Q200,80 150,82 Q100,80 58,110 Z" fill="${c}"/>` },
      { id: "long", label: "Long Straight", tier: "common", tags: ["fantasy", "royal"], render: (c) => `<path d="M58,105 Q70,50 150,54 Q230,50 242,105 Q234,90 150,80 Q66,90 58,105 Z" fill="${c}"/>
        <rect x="55" y="90" width="24" height="150" rx="12" fill="${c}"/>
        <rect x="221" y="90" width="24" height="150" rx="12" fill="${c}"/>` },
      { id: "bob", label: "Wavy Bob", tier: "rare", tags: ["cute"], render: (c) => `<path d="M58,110 Q70,52 150,56 Q230,52 242,110 Q236,95 150,84 Q64,95 58,110 Z" fill="${c}"/>
        <path d="M56,95 q-10,45 8,70 q10,-30 4,-70 z" fill="${c}"/>
        <path d="M244,95 q10,45 -8,70 q-10,-30 -4,-70 z" fill="${c}"/>` },
      { id: "afro", label: "Curly Afro", tier: "rare", tags: ["cool", "gamer"], render: (c) => `<circle cx="150" cy="88" r="72" fill="${c}"/>
        ${[0,45,90,135,180,225,270,315].map(a=>{const x=150+66*Math.cos(a*Math.PI/180),y=88+66*Math.sin(a*Math.PI/180);return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="20" fill="${c}"/>`;}).join("")}` },
      { id: "ponytail", label: "Ponytail", tier: "rare", tags: ["gamer", "cool"], render: (c) => `<ellipse cx="150" cy="98" rx="90" ry="46" fill="${c}"/>
        <ellipse cx="222" cy="150" rx="15" ry="46" fill="${c}" transform="rotate(18 222 150)"/>` },
      { id: "bun", label: "Bun", tier: "common", tags: ["cute", "pro"], render: (c) => `<ellipse cx="150" cy="100" rx="88" ry="44" fill="${c}"/><circle cx="150" cy="52" r="22" fill="${c}"/>` },
      { id: "mohawk", label: "Mohawk", tier: "epic", tags: ["cool", "gamer", "monster"], render: (c) => `<rect x="136" y="12" width="28" height="110" rx="14" fill="${c}"/>` },
      { id: "spiky", label: "Spiky", tier: "epic", tags: ["cool", "scifi"], render: (c) => `${[70,100,130,160,190,220].map((x,i)=>`<polygon points="${x-14},95 ${x+14},95 ${x},${30+((i%2)*14)}" fill="${c}"/>`).join("")}<ellipse cx="150" cy="105" rx="86" ry="30" fill="${c}"/>` }
    ]
  },
  {
    key: "hairColor", name: "Hair Color",
    options: [
      { id: "black", label: "Black", tier: "common", tags: ["cool", "pro"], hex: "#2b2430" },
      { id: "brown", label: "Brown", tier: "common", tags: ["pro"], hex: "#5b3a29" },
      { id: "blonde", label: "Blonde", tier: "common", tags: ["cute", "royal"], hex: "#e8c873" },
      { id: "auburn", label: "Auburn", tier: "common", tags: ["fantasy"], hex: "#9a4a2b" },
      { id: "platinum", label: "Platinum", tier: "rare", tags: ["royal", "scifi"], hex: "#eef0f5" },
      { id: "blue", label: "Blue", tier: "rare", tags: ["scifi", "cool"], hex: "#4da3ff" },
      { id: "pink", label: "Pink", tier: "rare", tags: ["cute", "gamer"], hex: "#ff8bd0" },
      { id: "green", label: "Green", tier: "rare", tags: ["monster", "fantasy"], hex: "#54c98a" },
      { id: "rainbow", label: "Rainbow", tier: "mythic", tags: ["fantasy", "gamer"], gradient: { type: "linear", stops: [[0,"#ff5c8a"],[0.33,"#ffbb33"],[0.66,"#23d5ab"],[1,"#7c5cff"]] } }
    ]
  },
  {
    key: "eyebrows", name: "Eyebrows",
    options: [
      { id: "straight", label: "Straight", tier: "common", tags: ["pro"], render: () => `<rect x="106" y="126" width="30" height="7" rx="3" fill="#2b2430"/><rect x="164" y="126" width="30" height="7" rx="3" fill="#2b2430"/>` },
      { id: "arched", label: "Arched", tier: "common", tags: ["cute"], render: () => `<path d="M106,132 Q121,118 136,128" stroke="#2b2430" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M164,128 Q179,118 194,132" stroke="#2b2430" stroke-width="6" fill="none" stroke-linecap="round"/>` },
      { id: "thick", label: "Thick", tier: "common", tags: ["cool"], render: () => `<rect x="104" y="122" width="34" height="11" rx="5" fill="#2b2430"/><rect x="162" y="122" width="34" height="11" rx="5" fill="#2b2430"/>` },
      { id: "angry", label: "Angry", tier: "rare", tags: ["monster", "cool"], render: () => `<rect x="106" y="120" width="30" height="7" rx="3" fill="#2b2430" transform="rotate(-14 121 124)"/><rect x="164" y="120" width="30" height="7" rx="3" fill="#2b2430" transform="rotate(14 179 124)"/>` },
      { id: "surprised", label: "Surprised", tier: "rare", tags: ["cute", "gamer"], render: () => `<path d="M106,120 Q121,106 136,120" stroke="#2b2430" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M164,120 Q179,106 194,120" stroke="#2b2430" stroke-width="6" fill="none" stroke-linecap="round"/>` }
    ]
  },
  {
    key: "eyes", name: "Eyes",
    options: [
      { id: "round", label: "Round", tier: "common", tags: ["cute", "pro"], render: (fill, patch) => baseEyes(14, "circle", fill, patch) },
      { id: "sleepy", label: "Sleepy", tier: "common", tags: ["pro"], render: (fill, patch) => baseEyes(12, "sleepy", fill, patch) },
      { id: "wide", label: "Wide", tier: "common", tags: ["gamer"], render: (fill, patch) => baseEyes(17, "circle", fill, patch) },
      { id: "wink", label: "Wink", tier: "rare", tags: ["cool"], render: (fill, patch) => baseEyes(14, "wink", fill, patch) },
      { id: "cat", label: "Cat", tier: "rare", tags: ["monster", "cool"], render: (fill, patch) => baseEyes(14, "cat", fill, patch) },
      { id: "star", label: "Star", tier: "epic", tags: ["fantasy", "gamer"], render: (fill, patch) => baseEyes(14, "star", fill, patch) },
      { id: "heart", label: "Heart", tier: "legendary", tags: ["cute", "royal"], render: (fill, patch) => baseEyes(14, "heart", fill, patch) }
    ]
  },
  {
    key: "eyeColor", name: "Eye Color",
    options: [
      { id: "brown", label: "Brown", tier: "common", tags: [], hex: "#6b4423" },
      { id: "blue", label: "Blue", tier: "common", tags: ["cool"], hex: "#3d7dca" },
      { id: "green", label: "Green", tier: "common", tags: ["fantasy"], hex: "#4caf6d" },
      { id: "amber", label: "Amber", tier: "common", tags: ["cool"], hex: "#d99a3d" },
      { id: "gray", label: "Gray", tier: "common", tags: ["pro"], hex: "#9aa0a8" },
      { id: "violet", label: "Violet", tier: "rare", tags: ["fantasy", "royal"], hex: "#9b6bff" },
      { id: "red", label: "Red", tier: "epic", tags: ["monster"], hex: "#e0453f" },
      { id: "galaxy", label: "Galaxy", tier: "mythic", tags: ["scifi", "fantasy"], gradient: { type: "radial", stops: [[0,"#ffffff"],[0.4,"#7c5cff"],[1,"#0a0817"]] } }
    ]
  },
  {
    key: "mouth", name: "Mouth",
    options: [
      { id: "smile", label: "Smile", tier: "common", tags: ["cute", "pro"], render: () => `<path d="M122,204 Q150,222 178,204" stroke="#8a3d3d" stroke-width="6" fill="none" stroke-linecap="round"/>` },
      { id: "smirk", label: "Smirk", tier: "common", tags: ["cool"], render: () => `<path d="M126,206 Q155,214 176,200" stroke="#8a3d3d" stroke-width="6" fill="none" stroke-linecap="round"/>` },
      { id: "flat", label: "Flat", tier: "common", tags: ["pro"], render: () => `<rect x="128" y="206" width="44" height="6" rx="3" fill="#8a3d3d"/>` },
      { id: "open", label: "Open", tier: "common", tags: ["gamer"], render: () => `<ellipse cx="150" cy="208" rx="18" ry="13" fill="#5c2323"/>` },
      { id: "surprised", label: "Surprised", tier: "rare", tags: ["cute"], render: () => `<circle cx="150" cy="208" r="9" fill="#5c2323"/>` },
      { id: "tongue", label: "Tongue Out", tier: "rare", tags: ["gamer", "cool"], render: () => `<path d="M122,202 Q150,220 178,202" stroke="#8a3d3d" stroke-width="6" fill="none" stroke-linecap="round"/><rect x="142" y="210" width="16" height="16" rx="8" fill="#ff8b8b"/>` },
      { id: "fangs", label: "Vampire", tier: "epic", tags: ["monster"], render: () => `<path d="M122,202 Q150,216 178,202" stroke="#8a3d3d" stroke-width="6" fill="none" stroke-linecap="round"/><polygon points="136,206 142,206 139,220" fill="#fff"/><polygon points="158,206 164,206 161,220" fill="#fff"/>` }
    ]
  },
  {
    key: "hat", name: "Hat",
    options: [
      { id: "none", label: "None", tier: "common", tags: [], hides: false, render: () => "" },
      { id: "cap", label: "Cap", tier: "common", tags: ["gamer", "cool"], hides: false, render: () => `<path d="M62,92 Q150,20 238,92 Q238,70 150,60 Q62,70 62,92 Z" fill="#3d5a99"/><path d="M150,60 Q205,64 224,88 Q205,78 150,76 Z" fill="#2c4272"/>` },
      { id: "beanie", label: "Beanie", tier: "common", tags: ["cool"], hides: false, render: () => `<path d="M60,98 Q150,10 240,98 Z" fill="#8a4a9c"/><rect x="60" y="88" width="180" height="20" rx="10" fill="#6e3980"/>` },
      { id: "headband", label: "Headband", tier: "common", tags: ["gamer", "pro"], hides: false, render: () => `<rect x="60" y="100" width="180" height="16" rx="8" fill="#e0453f"/>` },
      { id: "bandana", label: "Bandana", tier: "common", tags: ["gamer", "monster"], hides: false, render: () => `<path d="M58,100 Q150,60 242,100 L232,118 Q150,84 68,118 Z" fill="#c9463c"/><polygon points="235,108 258,128 240,132" fill="#c9463c"/>` },
      { id: "helmet", label: "Helmet", tier: "rare", tags: ["scifi"], hides: true, render: (uid) => `<path d="M56,150 Q56,40 150,40 Q244,40 244,150 L244,168 Q150,190 56,168 Z" fill="#b9c2cf"/>
        <rect x="96" y="128" width="108" height="34" rx="10" fill="#22304a" opacity="0.9"/>
        <rect x="66" y="150" width="168" height="14" fill="#8b95a6"/>` },
      { id: "wizard", label: "Wizard Hat", tier: "epic", tags: ["fantasy"], hides: true, render: () => `<ellipse cx="150" cy="96" rx="98" ry="16" fill="#4a3480"/>
        <polygon points="150,-10 108,96 192,96" fill="#5c3fa3"/>
        ${star(150, 30, 8, "#ffbb33")}` },
      { id: "crown", label: "Crown", tier: "legendary", tags: ["royal"], hides: false, render: () => `<polygon points="76,96 96,50 124,84 150,44 176,84 204,50 224,96" fill="#ffcf4d" stroke="#c99a1e" stroke-width="3"/>
        <circle cx="150" cy="70" r="7" fill="#ff5c8a"/><circle cx="106" cy="82" r="5" fill="#4da3ff"/><circle cx="194" cy="82" r="5" fill="#4da3ff"/>` },
      { id: "halo", label: "Halo", tier: "mythic", tags: ["fantasy", "royal"], hides: false, render: () => `<ellipse cx="150" cy="32" rx="46" ry="12" fill="none" stroke="#ffe9a8" stroke-width="7"/>
        <ellipse cx="150" cy="32" rx="46" ry="12" fill="none" stroke="#fffceb" stroke-width="2"/>` }
    ]
  },
  {
    key: "accessory", name: "Accessory",
    options: [
      { id: "none", label: "None", tier: "common", tags: [], render: () => "" },
      { id: "glasses", label: "Glasses", tier: "common", tags: ["pro"], render: () => `<g stroke="#2b2430" stroke-width="4" fill="none"><rect x="100" y="140" width="38" height="26" rx="8"/><rect x="162" y="140" width="38" height="26" rx="8"/><line x1="138" y1="150" x2="162" y2="150"/></g>` },
      { id: "sunglasses", label: "Sunglasses", tier: "common", tags: ["cool"], render: () => `<g><rect x="98" y="138" width="42" height="28" rx="9" fill="#1c1c22"/><rect x="160" y="138" width="42" height="28" rx="9" fill="#1c1c22"/><rect x="140" y="148" width="20" height="6" fill="#1c1c22"/></g>` },
      { id: "earring", label: "Earring", tier: "common", tags: ["cute"], render: () => `<circle cx="60" cy="172" r="6" fill="#ffcf4d"/><circle cx="240" cy="172" r="6" fill="#ffcf4d"/>` },
      { id: "monocle", label: "Monocle", tier: "rare", tags: ["royal", "pro"], render: () => `<circle cx="180" cy="152" r="20" fill="none" stroke="#ffcf4d" stroke-width="4"/><line x1="196" y1="168" x2="206" y2="200" stroke="#ffcf4d" stroke-width="3"/>` },
      { id: "nosering", label: "Nose Ring", tier: "rare", tags: ["cool"], render: () => `<circle cx="150" cy="190" r="6" fill="none" stroke="#dcdfe6" stroke-width="3"/>` },
      { id: "eyepatch", label: "Eyepatch", tier: "rare", tags: ["monster"], render: () => `<ellipse cx="182" cy="150" rx="18" ry="16" fill="#1c1c22"/><line x1="164" y1="140" x2="70" y2="110" stroke="#1c1c22" stroke-width="4"/>` },
      { id: "thirdeye", label: "Third Eye", tier: "mythic", tags: ["fantasy", "monster"], render: () => `<g>${baseEyes(9, "circle", "#9b6bff", false).replace(/cx="118"/g,'cx="150"').replace(/cx="182"/g,'cx="150"')}<circle cx="150" cy="108" r="12" fill="#fff" stroke="#2b2430" stroke-width="2"/></g>` }
    ]
  },
  {
    key: "effect", name: "Special Effect",
    options: [
      { id: "none", label: "None", tier: "common", tags: [], renderBack: () => "", renderFront: () => "" },
      { id: "sparkle", label: "Sparkle", tier: "rare", tags: ["cute", "fantasy"], renderFront: (uid) => `${star(40,60,10,"#fff")}${star(266,90,7,"#fff")}${star(30,220,8,"#fff")}${star(272,230,10,"#fff")}` },
      { id: "fire", label: "Fire Aura", tier: "epic", tags: ["monster", "cool"], renderBack: () => `<path d="M150,290 C90,260 70,210 100,170 C95,210 120,225 130,205 C125,235 150,240 150,215 C150,240 175,235 170,205 C180,225 205,210 200,170 C230,210 210,260 150,290 Z" fill="#ff7a3d" opacity="0.85"/>` },
      { id: "galaxyring", label: "Galaxy Ring", tier: "legendary", tags: ["scifi", "fantasy"], renderBack: (uid) => `<circle cx="150" cy="150" r="128" fill="none" stroke="#7c5cff" stroke-width="3" stroke-dasharray="6 10" opacity="0.8"/>` },
      { id: "rainbow", label: "Rainbow Aura", tier: "mythic", tags: ["fantasy", "royal"], renderBack: (uid) => `<circle cx="150" cy="150" r="132" fill="none" stroke="url(#${gradId('rainbow-ring',uid)})" stroke-width="10" opacity="0.55"/>`, gradient: { type: "linear", stops: [[0,"#ff5c8a"],[0.5,"#ffbb33"],[1,"#4da3ff"]] } }
    ]
  }
];
const LAYERS_MAP = Object.fromEntries(LAYERS.map(l => [l.key, l]));
const HAIR_HIDING_HATS = new Set(LAYERS_MAP.hat.options.filter(o => o.hides).map(o => o.id));

function starsField(uid, color) {
  let s = "";
  const rng = mulberry32(hashStringToInt(uid + color));
  for (let i = 0; i < 18; i++) {
    s += `<circle cx="${(rng()*300).toFixed(1)}" cy="${(rng()*300).toFixed(1)}" r="${(rng()*1.6+0.4).toFixed(1)}" fill="${color}" opacity="${(rng()*0.6+0.3).toFixed(2)}"/>`;
  }
  return s;
}
function baseEyes(r, style, fill, patch) {
  const one = (cx, style2) => {
    if (style2 === "sleepy") {
      return `<path d="M${cx-16},150 Q${cx},142 ${cx+16},150 Q${cx},156 ${cx-16},150 Z" fill="#fff"/><circle cx="${cx}" cy="150" r="5" fill="${fill}"/>`;
    }
    if (style2 === "wink-closed") {
      return `<path d="M${cx-15},150 Q${cx},158 ${cx+15},150" stroke="#2b2430" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    }
    if (style2 === "cat") {
      return `<path d="M${cx-16},150 Q${cx},130 ${cx+16},150 Q${cx},170 ${cx-16},150 Z" fill="#fff"/><rect x="${cx-2.5}" y="141" width="5" height="18" rx="2.5" fill="${fill}"/>`;
    }
    let inner = `<circle cx="${cx}" cy="150" r="${r*0.5}" fill="${fill}"/><circle cx="${cx}" cy="150" r="${r*0.2}" fill="#20140f"/>`;
    if (style2 === "star") inner = star(cx, 150, r*0.55, fill);
    if (style2 === "heart") inner = heart(cx, 150, r*0.6, fill);
    return `<circle cx="${cx}" cy="150" r="${r}" fill="#fff"/>${inner}`;
  };
  const leftCx = 118, rightCx = 182;
  let left = one(leftCx, style === "wink" ? "wink-closed" : style);
  let right = one(rightCx, style);
  if (patch) left = ""; // eyepatch covers left eye visually
  return `<g>${left}${right}</g>`;
}

/* ---------------------------------------------------------------------
   5. PRESETS  (bias weights toward a vibe, tag-based)
   --------------------------------------------------------------------- */
const PRESETS = [
  { id: "random", label: "Completely Random", emoji: "🎲", boost: {} },
  { id: "cute", label: "Cute", emoji: "😀", boost: { cute: 6 } },
  { id: "cool", label: "Cool", emoji: "😎", boost: { cool: 6 } },
  { id: "pro", label: "Professional", emoji: "👔", boost: { pro: 6 } },
  { id: "fantasy", label: "Fantasy", emoji: "🧙", boost: { fantasy: 7 } },
  { id: "scifi", label: "Sci-Fi", emoji: "🤖", boost: { scifi: 7 } },
  { id: "monster", label: "Monster", emoji: "👹", boost: { monster: 7 } },
  { id: "gamer", label: "Gamer", emoji: "🎮", boost: { gamer: 6 } },
  { id: "royal", label: "Royal", emoji: "👑", boost: { royal: 7 } }
];
const PRESETS_MAP = Object.fromEntries(PRESETS.map(p => [p.id, p]));

/* ---------------------------------------------------------------------
   6. NAME + PERSONALITY GENERATION
   --------------------------------------------------------------------- */
const NAME_ADJ = ["Captain","Shadow","Luna","Pixel","Cyber","Blue","Crimson","Golden","Mystic","Neon","Solar","Frost","Iron","Silent","Electric","Velvet","Rogue","Cosmic","Wild","Lucky","Rustic","Astral","Feral","Quiet"];
const NAME_NOUN = ["Nova","Fox","Byte","Wizard","Ninja","Panda","Wolf","Comet","Falcon","Phoenix","Dragon","Raven","Tiger","Storm","Specter","Otter","Griffin","Ember","Yeti","Nomad","Sparrow","Golem","Orbit","Marble"];
const MOODS = ["Happy","Curious","Sleepy","Mischievous","Determined","Chill","Fierce","Dreamy","Playful","Focused"];
const POWERS = ["Laser Vision","Time Warp","Shadow Step","Fireball","Mind Read","Super Speed","Invisibility","Shape Shift","Frost Touch","Telekinesis","Sonic Roar","Star Call"];
const WEAKNESSES = ["Coffee","Mondays","Loud Noises","Bright Light","Deadlines","Cold Weather","Small Talk","Spicy Food","Silence","Crowds"];
const FOODS = ["Pizza","Ramen","Tacos","Sushi","Pancakes","Mango","Dumplings","Ice Cream","Curry","Waffles"];
const JOBS = ["Space Engineer","Dream Architect","Pixel Painter","Storm Chaser","Code Wizard","Monster Tamer","Star Cartographer","Potion Brewer","Signal Hacker","Cloud Shepherd"];

function pick(arr, rng) { return arr[Math.floor(rng() * arr.length)]; }

/* ---------------------------------------------------------------------
   7. WEIGHTED PICK  (with smart rules + preset boosts)
   --------------------------------------------------------------------- */
function pickForLayer(layer, rng, preset) {
  const weighted = layer.options.map(opt => {
    let w = TIER_WEIGHTS[opt.tier] || 1;
    if (preset && preset.boost) {
      for (const tag of opt.tags || []) {
        if (preset.boost[tag]) w *= preset.boost[tag];
      }
    }
    return { opt, w };
  });
  const total = weighted.reduce((s, x) => s + x.w, 0);
  let r = rng() * total;
  for (const item of weighted) {
    if (r < item.w) return item.opt;
    r -= item.w;
  }
  return weighted[weighted.length - 1].opt;
}

/* ---------------------------------------------------------------------
   8. APP STATE
   --------------------------------------------------------------------- */
const STORAGE = {
  favorites: "af_favorites_v1",
  stats: "af_stats_v1",
  theme: "af_theme_v1",
  accent: "af_accent_v1",
  sound: "af_sound_v1"
};

function loadJSON(key, fallback) {
  try { const v = JSON.parse(localStorage.getItem(key)); return v === null || v === undefined ? fallback : v; }
  catch { return fallback; }
}
function saveJSON(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch {} }

const App = {
  locks: {},                 // { layerKey: true }
  current: null,             // current avatar state object
  history: [],                // array of avatar state objects
  historyIndex: -1,
  activePreset: "random",
  favorites: loadJSON(STORAGE.favorites, []),
  stats: loadJSON(STORAGE.stats, { genCount: 0, favCount: 0, sawEpic: false, sawLegendary: false, sawMythic: false, downloaded: false, usedLock: false, usedSeed: false, unlocked: [] }),
  soundOn: loadJSON(STORAGE.sound, true)
};
LAYERS.forEach(l => { App.locks[l.key] = false; });

/* ---------------------------------------------------------------------
   9. AVATAR GENERATION
   --------------------------------------------------------------------- */
function generateAvatarState(seed, presetId) {
  const rng = mulberry32(seed);
  const preset = PRESETS_MAP[presetId] || PRESETS_MAP.random;
  const picks = {};
  LAYERS.forEach(layer => {
    if (App.locks[layer.key] && App.current) {
      picks[layer.key] = App.current.picks[layer.key];
    } else {
      picks[layer.key] = pickForLayer(layer, rng, preset).id;
    }
  });

  // overall rarity = rarest single option chosen
  let rank = 0, rareLabel = "common";
  LAYERS.forEach(layer => {
    const opt = layer.options.find(o => o.id === picks[layer.key]);
    const r = TIER_RANK[opt.tier] ?? 0;
    if (r > rank) { rank = r; rareLabel = opt.tier; }
  });

  const name = `${pick(NAME_ADJ, rng)} ${pick(NAME_NOUN, rng)}`;
  const personality = {
    mood: pick(MOODS, rng),
    power: pick(POWERS, rng),
    weakness: pick(WEAKNESSES, rng),
    food: pick(FOODS, rng),
    job: pick(JOBS, rng),
    powerLevel: Math.floor(rng() * 9900) + 100,
    iq: Math.floor(rng() * 80) + 80,
    magic: Math.floor(rng() * 101),
    luck: Math.floor(rng() * 5) + 1
  };

  return { seed, presetId, picks, tier: rareLabel, name, personality };
}

function buildAvatarInnerSVG(state, uid) {
  const get = key => LAYERS_MAP[key].options.find(o => o.id === state.picks[key]);
  const bg = get("background"), skin = get("skin"), hair = get("hair"), hairColor = get("hairColor"),
        brows = get("eyebrows"), eyes = get("eyes"), eyeColor = get("eyeColor"), mouth = get("mouth"),
        hat = get("hat"), accessory = get("accessory"), effect = get("effect");

  const hideHair = HAIR_HIDING_HATS.has(hat.id);
  const isPatch = accessory.id === "eyepatch";

  let defs = "";
  [bg, hairColor, eyeColor, effect].forEach(o => { defs += gradientDefs(o, uid); });

  let out = `<defs>${defs}</defs>`;
  out += `<g class="layer"><rect x="0" y="0" width="300" height="300" rx="26" fill="${fillOf(bg, uid)}"/>${bg.extra ? bg.extra(uid) : ""}</g>`;
  if (effect.renderBack) out += `<g class="layer">${effect.renderBack(uid)}</g>`;
  out += `<g class="layer"><circle cx="150" cy="168" r="92" fill="${skin.hex}"/><rect x="122" y="230" width="56" height="46" fill="${skin.hex}"/></g>`;
  if (!hideHair && hair.id !== "bald") out += `<g class="layer">${hair.render(fillOf(hairColor, uid))}</g>`;
  out += `<g class="layer">${brows.render()}</g>`;
  out += `<g class="layer">${eyes.render(fillOf(eyeColor, uid), isPatch)}</g>`;
  out += `<g class="layer">${mouth.render()}</g>`;
  out += `<g class="layer">${accessory.render(uid)}</g>`;
  out += `<g class="layer">${hat.render(uid)}</g>`;
  if (effect.renderFront) out += `<g class="layer">${effect.renderFront(uid)}</g>`;
  return out;
}

function totalCombinations() {
  return LAYERS.reduce((acc, l) => acc * l.options.length, 1);
}
function formatBigNumber(n) {
  if (n >= 1e9) return (n / 1e9).toFixed(2) + "B";
  if (n >= 1e6) return (n / 1e6).toFixed(2) + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(1) + "K";
  return String(n);
}

/* ---------------------------------------------------------------------
   10. SOUND (synth beeps, no audio files needed)
   --------------------------------------------------------------------- */
let audioCtx = null;
function beep(freq = 440, dur = 0.08, type = "sine", vol = 0.05) {
  if (!App.soundOn) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type; osc.frequency.value = freq;
    gain.gain.value = vol;
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start();
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
    osc.stop(audioCtx.currentTime + dur + 0.02);
  } catch {}
}
const SOUND = {
  click: () => beep(520, 0.06, "square", 0.04),
  roll: () => beep(300, 0.05, "triangle", 0.04),
  reveal: () => beep(700, 0.12, "sine", 0.06),
  legendary: () => { beep(660,0.1,"sine",0.07); setTimeout(()=>beep(880,0.15,"sine",0.07),90); },
  save: () => beep(880, 0.08, "sine", 0.05)
};

/* ---------------------------------------------------------------------
   11. ACHIEVEMENTS
   --------------------------------------------------------------------- */
const ACHIEVEMENTS = [
  { id: "first_gen", name: "First Roll", desc: "Generate your first avatar", ico: "🎲", check: s => s.genCount >= 1 },
  { id: "gen10", name: "Serial Roller", desc: "Generate 10 avatars", ico: "🔄", check: s => s.genCount >= 10 },
  { id: "gen50", name: "Avatar Addict", desc: "Generate 50 avatars", ico: "🌀", check: s => s.genCount >= 50 },
  { id: "first_fav", name: "Keeper", desc: "Save your first favorite", ico: "❤️", check: s => s.favCount >= 1 },
  { id: "fav5", name: "Curator", desc: "Save 5 favorites", ico: "🖼️", check: s => s.favCount >= 5 },
  { id: "first_epic", name: "Getting Fancy", desc: "Roll an Epic avatar", ico: "💜", check: s => s.sawEpic },
  { id: "first_legendary", name: "Shiny!", desc: "Roll a Legendary avatar", ico: "⭐", check: s => s.sawLegendary },
  { id: "first_mythic", name: "Mythic Hunter", desc: "Roll a Mythic avatar", ico: "🌈", check: s => s.sawMythic },
  { id: "first_download", name: "Take It With You", desc: "Download an avatar", ico: "⬇️", check: s => s.downloaded },
  { id: "first_lock", name: "Lock It In", desc: "Lock a layer", ico: "🔒", check: s => s.usedLock },
  { id: "seed_load", name: "Time Traveler", desc: "Load an avatar from a seed", ico: "⏳", check: s => s.usedSeed }
];

function saveStats() { saveJSON(STORAGE.stats, App.stats); }

function checkAchievements() {
  const newly = [];
  ACHIEVEMENTS.forEach(a => {
    const already = App.stats.unlocked.includes(a.id);
    if (!already && a.check(App.stats)) {
      App.stats.unlocked.push(a.id);
      newly.push(a);
    }
  });
  if (newly.length) {
    saveStats();
    newly.forEach(a => toast(`🏆 Achievement unlocked: ${a.name}`));
    renderAchievements();
  }
}

/* ---------------------------------------------------------------------
   12. RENDER / UI
   --------------------------------------------------------------------- */
const el = id => document.getElementById(id);

function toast(msg) {
  const stack = el("toastStack");
  const div = document.createElement("div");
  div.className = "toast";
  div.textContent = msg;
  stack.appendChild(div);
  setTimeout(() => div.remove(), 3100);
}

function renderAvatarToSVG(svgEl, state, uid) {
  svgEl.innerHTML = `<title>${escapeHTML(state.name)} — ${TIER_LABEL[state.tier]} avatar</title>` + buildAvatarInnerSVG(state, uid);
}
function escapeHTML(s) { return s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

function updateStageUI(state) {
  renderAvatarToSVG(el("avatarSvg"), state, "main");

  const frame = el("avatarFrame");
  frame.className = "avatar-frame tier-" + state.tier;

  const badge = el("rarityBadge");
  badge.dataset.tier = state.tier;
  el("rarityLabel").textContent = TIER_LABEL[state.tier];

  el("avatarName").textContent = state.name;
  el("seedDisplay").textContent = state.seed;
  el("genCount").textContent = App.stats.genCount;

  const p = state.personality;
  el("personalityGrid").innerHTML = [
    ["Mood", p.mood], ["Power", p.power], ["Weakness", p.weakness],
    ["Food", p.food], ["Job", p.job], ["Power Lv.", p.powerLevel],
    ["IQ", p.iq], ["Magic", p.magic + "%"], ["Luck", "★".repeat(p.luck) + "☆".repeat(5 - p.luck)]
  ].map(([k, v]) => `<div class="pill"><span class="k">${k}</span><span class="v">${v}</span></div>`).join("");

  el("totalCombos").textContent = formatBigNumber(totalCombinations());
  el("favCount").textContent = App.favorites.length;
  el("historyCount").textContent = App.history.length;

  el("prevBtn").disabled = App.historyIndex <= 0;
  el("nextBtn").disabled = App.historyIndex >= App.history.length - 1;

  const url = new URL(window.location.href);
  url.searchParams.set("seed", state.seed);
  window.history.replaceState({}, "", url);

  renderLayerList(state);
}

function renderLayerList(state) {
  const list = el("layerList");
  list.innerHTML = LAYERS.map(layer => {
    const current = layer.options.find(o => o.id === state.picks[layer.key]);
    const locked = App.locks[layer.key];
    const chips = layer.options.map(o => `
      <button class="option-chip ${o.id === current.id ? "selected" : ""}" data-tier="${o.tier}" data-layer="${layer.key}" data-opt="${o.id}">${o.label}</button>
    `).join("");
    return `
      <div class="layer-row">
        <div class="layer-row-head">
          <span class="name">${layer.name}</span>
          <span class="current">${current.label}</span>
          <button class="lock-btn ${locked ? "on" : ""}" data-lock="${layer.key}" title="Lock this layer" aria-pressed="${locked}">${locked ? "🔒" : "🔓"}</button>
        </div>
        <div class="option-row">${chips}</div>
      </div>`;
  }).join("");
}

function renderPresets() {
  el("presetGrid").innerHTML = PRESETS.map(p => `
    <button class="preset-btn ${App.activePreset === p.id ? "active" : ""}" data-preset="${p.id}">
      <span class="emoji">${p.emoji}</span><span class="label">${p.label}</span>
    </button>`).join("");
}

function renderGallery() {
  const grid = el("galleryGrid");
  if (!App.favorites.length) {
    grid.innerHTML = `<p class="empty-state">No favorites yet. Hit "Save Favorite" on an avatar you like.</p>`;
    return;
  }
  grid.innerHTML = App.favorites.map((fav, i) => `
    <div class="gallery-card" data-index="${i}">
      <button class="remove" data-remove="${i}" title="Remove" aria-label="Remove favorite">✕</button>
      <svg viewBox="0 0 300 300" data-thumb="${i}"></svg>
      <div class="name">${fav.name}</div>
    </div>`).join("");
  App.favorites.forEach((fav, i) => {
    const svg = grid.querySelector(`svg[data-thumb="${i}"]`);
    if (svg) svg.innerHTML = buildAvatarInnerSVG(fav, "fav" + i);
  });
}

function renderAchievements() {
  el("achievementList").innerHTML = ACHIEVEMENTS.map(a => `
    <div class="achievement ${App.stats.unlocked.includes(a.id) ? "unlocked" : ""}">
      <span class="ico">${a.ico}</span>
      <span class="txt"><strong>${a.name}</strong><span>${a.desc}</span></span>
    </div>`).join("");
}

/* ---------------------------------------------------------------------
   13. CORE ACTIONS
   --------------------------------------------------------------------- */
function commitNewAvatar(state, { fromHistory = false, silent = false } = {}) {
  App.current = state;
  if (!fromHistory) {
    // trim forward history if we branched from the middle
    App.history = App.history.slice(0, App.historyIndex + 1);
    App.history.push(state);
    App.historyIndex = App.history.length - 1;
    App.stats.genCount++;
    if (state.tier === "epic") App.stats.sawEpic = true;
    if (state.tier === "legendary") App.stats.sawLegendary = true;
    if (state.tier === "mythic") App.stats.sawMythic = true;
    saveStats();
  }
  updateStageUI(state);
  if (!silent) checkAchievements();
}

function doRandomize(presetIdOverride) {
  const presetId = presetIdOverride || App.activePreset;
  const seed = randomSeedInt();
  SOUND.roll();
  const overlay = el("diceOverlay");
  const frame = el("avatarFrame");
  overlay.classList.remove("hidden");
  frame.classList.add("rolling");
  const steps = ["Shuffling layers...", "Rolling hair...", "Rolling eyes...", "Rolling accessories...", "Finalizing..."];
  let i = 0;
  el("diceStatus").textContent = steps[0];
  const stepTimer = setInterval(() => {
    i++;
    if (i < steps.length) el("diceStatus").textContent = steps[i];
  }, 130);

  setTimeout(() => {
    clearInterval(stepTimer);
    const state = generateAvatarState(seed, presetId);
    commitNewAvatar(state);
    overlay.classList.add("hidden");
    frame.classList.remove("rolling");
    if (state.tier === "legendary" || state.tier === "mythic") { SOUND.legendary(); toast(`✨ ${TIER_LABEL[state.tier]} avatar!`); }
    else SOUND.reveal();
  }, 650);
}

function goHistory(delta) {
  const idx = App.historyIndex + delta;
  if (idx < 0 || idx >= App.history.length) return;
  App.historyIndex = idx;
  SOUND.click();
  commitNewAvatar(App.history[idx], { fromHistory: true });
}

function toggleLock(layerKey) {
  App.locks[layerKey] = !App.locks[layerKey];
  if (App.locks[layerKey]) { App.stats.usedLock = true; saveStats(); }
  SOUND.click();
  renderLayerList(App.current);
  checkAchievements();
}

function setLayerOption(layerKey, optId) {
  const state = JSON.parse(JSON.stringify(App.current));
  state.picks[layerKey] = optId;
  // recompute rarity
  let rank = 0, rareLabel = "common";
  LAYERS.forEach(layer => {
    const opt = layer.options.find(o => o.id === state.picks[layer.key]);
    const r = TIER_RANK[opt.tier] ?? 0;
    if (r > rank) { rank = r; rareLabel = opt.tier; }
  });
  state.tier = rareLabel;
  state.seed = randomSeedInt(); // manual edits get a fresh seed id
  SOUND.click();
  commitNewAvatar(state);
}

function saveFavorite() {
  if (!App.current) return;
  const exists = App.favorites.some(f => f.seed === App.current.seed && JSON.stringify(f.picks) === JSON.stringify(App.current.picks));
  if (exists) { toast("Already in your gallery"); return; }
  App.favorites.unshift(App.current);
  if (App.favorites.length > 60) App.favorites.pop();
  saveJSON(STORAGE.favorites, App.favorites);
  App.stats.favCount++;
  saveStats();
  SOUND.save();
  toast("❤️ Saved to gallery");
  renderGallery();
  updateStageUI(App.current);
  checkAchievements();
}

function removeFavorite(index) {
  App.favorites.splice(index, 1);
  saveJSON(STORAGE.favorites, App.favorites);
  renderGallery();
  updateStageUI(App.current);
}

function loadFavorite(index) {
  const fav = App.favorites[index];
  if (!fav) return;
  SOUND.click();
  commitNewAvatar(fav);
  toast(`Loaded "${fav.name}"`);
}

function downloadPNG() {
  const svg = el("avatarSvg");
  const serializer = new XMLSerializer();
  const svgStr = serializer.serializeToString(svg);
  const svg64 = btoa(unescape(encodeURIComponent(svgStr)));
  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 900; canvas.height = 900;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0, 900, 900);
    canvas.toBlob(blob => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${slug(App.current.name)}-${App.current.seed}.png`;
      a.click();
      App.stats.downloaded = true; saveStats(); checkAchievements();
    });
  };
  img.src = "data:image/svg+xml;base64," + svg64;
}
function downloadSVG() {
  const svg = el("avatarSvg");
  const serializer = new XMLSerializer();
  const svgStr = serializer.serializeToString(svg);
  const blob = new Blob([svgStr], { type: "image/svg+xml" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${slug(App.current.name)}-${App.current.seed}.svg`;
  a.click();
  App.stats.downloaded = true; saveStats(); checkAchievements();
}
function slug(s) { return s.toLowerCase().replace(/[^a-z0-9]+/g, "-"); }

function shareLink() {
  const url = new URL(window.location.href);
  url.searchParams.set("seed", App.current.seed);
  navigator.clipboard?.writeText(url.toString()).then(() => {
    toast("🔗 Link copied to clipboard");
  }).catch(() => {
    toast(url.toString());
  });
}

function applySeed(rawSeed) {
  const num = parseInt(String(rawSeed).replace(/[^0-9]/g, ""), 10);
  if (!num || Number.isNaN(num)) { toast("Enter a numeric seed"); return; }
  const state = generateAvatarState(num, "random");
  App.stats.usedSeed = true; saveStats();
  commitNewAvatar(state);
  toast(`Loaded seed ${num}`);
}

/* ---------------------------------------------------------------------
   14. THEME / ACCENT / SOUND TOGGLES
   --------------------------------------------------------------------- */
function applyTheme(theme) {
  document.body.dataset.theme = theme;
  saveJSON(STORAGE.theme, theme);
  el("themeToggle").querySelector(".icon").textContent = theme === "dark" ? "🌙" : "☀️";
  el("themeToggle").setAttribute("aria-pressed", theme === "light");
}
function applyAccent(accent) {
  document.body.dataset.accent = accent;
  saveJSON(STORAGE.accent, accent);
}

/* ---------------------------------------------------------------------
   15. EVENT WIRING
   --------------------------------------------------------------------- */
function wireEvents() {
  el("randomizeBtn").addEventListener("click", () => doRandomize());
  el("prevBtn").addEventListener("click", () => goHistory(-1));
  el("nextBtn").addEventListener("click", () => goHistory(1));
  el("favoriteBtn").addEventListener("click", saveFavorite);
  el("downloadPng").addEventListener("click", downloadPNG);
  el("downloadSvg").addEventListener("click", downloadSVG);
  el("shareBtn").addEventListener("click", shareLink);
  el("applySeedBtn").addEventListener("click", () => applySeed(el("seedInput").value));
  el("seedInput").addEventListener("keydown", e => { if (e.key === "Enter") applySeed(el("seedInput").value); });

  el("presetGrid").addEventListener("click", e => {
    const btn = e.target.closest("[data-preset]");
    if (!btn) return;
    App.activePreset = btn.dataset.preset;
    renderPresets();
    SOUND.click();
    doRandomize(App.activePreset);
  });

  el("layerList").addEventListener("click", e => {
    const lockBtn = e.target.closest("[data-lock]");
    if (lockBtn) { toggleLock(lockBtn.dataset.lock); return; }
    const chip = e.target.closest(".option-chip");
    if (chip) { setLayerOption(chip.dataset.layer, chip.dataset.opt); }
  });

  el("galleryGrid").addEventListener("click", e => {
    const rm = e.target.closest("[data-remove]");
    if (rm) { removeFavorite(parseInt(rm.dataset.remove, 10)); return; }
    const card = e.target.closest(".gallery-card");
    if (card) loadFavorite(parseInt(card.dataset.index, 10));
  });

  document.querySelectorAll(".tab").forEach(tab => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach(t => { t.classList.remove("active"); t.setAttribute("aria-selected", "false"); });
      document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
      tab.classList.add("active");
      tab.setAttribute("aria-selected", "true");
      el("panel-" + tab.dataset.tab).classList.add("active");
      SOUND.click();
    });
  });

  el("themeToggle").addEventListener("click", () => {
    const next = document.body.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(next);
    SOUND.click();
  });

  el("settingsToggle").addEventListener("click", () => {
    el("accentPanel").classList.toggle("hidden");
  });
  document.addEventListener("click", e => {
    if (!e.target.closest("#accentPanel") && !e.target.closest("#settingsToggle")) {
      el("accentPanel").classList.add("hidden");
    }
  });
  document.querySelectorAll(".accent-swatch").forEach(sw => {
    sw.addEventListener("click", () => { applyAccent(sw.dataset.accent); SOUND.click(); });
  });

  el("soundToggle").addEventListener("click", () => {
    App.soundOn = !App.soundOn;
    saveJSON(STORAGE.sound, App.soundOn);
    el("soundToggle").querySelector(".icon").textContent = App.soundOn ? "🔊" : "🔇";
    el("soundToggle").setAttribute("aria-pressed", String(App.soundOn));
    if (App.soundOn) SOUND.click();
  });

  // keyboard shortcut: spacebar randomizes (when not typing in a field)
  document.addEventListener("keydown", e => {
    if (e.code === "Space" && document.activeElement.tagName !== "INPUT" && document.activeElement.tagName !== "BUTTON") {
      e.preventDefault();
      doRandomize();
    }
  });
}

/* ---------------------------------------------------------------------
   16. INIT
   --------------------------------------------------------------------- */
function init() {
  applyTheme(loadJSON(STORAGE.theme, "dark"));
  applyAccent(loadJSON(STORAGE.accent, "violet"));
  el("soundToggle").querySelector(".icon").textContent = App.soundOn ? "🔊" : "🔇";
  el("soundToggle").setAttribute("aria-pressed", String(App.soundOn));

  renderPresets();
  renderGallery();
  renderAchievements();
  wireEvents();

  const urlSeed = new URL(window.location.href).searchParams.get("seed");
  const seed = urlSeed ? parseInt(urlSeed, 10) : randomSeedInt();
  const state = generateAvatarState(seed && !Number.isNaN(seed) ? seed : randomSeedInt(), "random");
  commitNewAvatar(state, { silent: true });
  App.stats.genCount = Math.max(App.stats.genCount, 1);
  saveStats();
  checkAchievements();
}

document.addEventListener("DOMContentLoaded", init);
