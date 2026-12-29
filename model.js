// ---------- DATA: clothes ----------
// Each group holds items with similar warmth. The first one is the default.
const GROUPS = {
  tee:         { slot: "Top",    icon: "tee",      items: ["T-shirt", "Polo shirt"] },
  longsleeve:  { slot: "Top",    icon: "shirt",    items: ["Long-sleeve shirt", "Flannel shirt"] },
  thermal:     { slot: "Top",    icon: "shirt",    items: ["Thermal top"] },
  sweater:     { slot: "Layer",  icon: "sweater",  items: ["Sweater", "Hoodie", "Cardigan"] },
  thick:       { slot: "Layer",  icon: "sweater",  items: ["Fleece and wool sweater"] },
  lightjacket: { slot: "Outer",  icon: "jacket",   items: ["Light jacket", "Denim jacket", "Windbreaker"] },
  coat:        { slot: "Outer",  icon: "coat",     items: ["Winter coat", "Wool coat"] },
  parka:       { slot: "Outer",  icon: "coat",     items: ["Heavy parka", "Down jacket"] },
  rainshell:   { slot: "Outer",  icon: "jacket",   items: ["Thin rain shell"] },
  rainjacket:  { slot: "Outer",  icon: "jacket",   items: ["Lined rain jacket"] },
  raincoat:    { slot: "Outer",  icon: "coat",     items: ["Waterproof winter coat"] },
  shorts:      { slot: "Bottom", icon: "shorts",   items: ["Shorts", "Skirt"] },
  thin:        { slot: "Bottom", icon: "trousers", items: ["Light trousers", "Long skirt"] },
  trousers:    { slot: "Bottom", icon: "trousers", items: ["Jeans", "Chinos"] },
  insulated:   { slot: "Bottom", icon: "trousers", items: ["Insulated trousers"] },
  layered:     { slot: "Bottom", icon: "trousers", items: ["Trousers and thermal leggings"] },
  joggers:     { slot: "Bottom", icon: "trousers", items: ["Joggers"] },
  sandals:     { slot: "Shoes",  icon: "shoe",     items: ["Sandals", "Canvas shoes"] },
  sneakers:    { slot: "Shoes",  icon: "shoe",     items: ["Sneakers", "Loafers"] },
  boots:       { slot: "Shoes",  icon: "boot",     items: ["Ankle boots", "Leather boots"] },
  winterboots: { slot: "Shoes",  icon: "boot",     items: ["Winter boots"] },
  running:     { slot: "Shoes",  icon: "shoe",     items: ["Running shoes"] },
  waterproof:  { slot: "Shoes",  icon: "boot",     items: ["Waterproof shoes"] },
  beanie:      { slot: "Extras", icon: "hat",      items: ["Beanie"] },
  gloves:      { slot: "Extras", icon: "hat",      items: ["Beanie and gloves"] },
  fullset:     { slot: "Extras", icon: "scarf",    items: ["Beanie, gloves and scarf"] },
};

// Outfit ladder: level 0 is the lightest, level 9 the warmest
const LEVELS = [
  ["tee", "shorts", "sandals"],
  ["tee", "thin", "sneakers"],
  ["longsleeve", "trousers", "sneakers"],
  ["longsleeve", "lightjacket", "trousers", "sneakers"],
  ["longsleeve", "sweater", "lightjacket", "trousers", "sneakers"],
  ["longsleeve", "sweater", "lightjacket", "trousers", "boots", "beanie"],
  ["longsleeve", "sweater", "coat", "trousers", "boots", "gloves"],
  ["thermal", "sweater", "coat", "trousers", "boots", "fullset"],
  ["thermal", "sweater", "parka", "insulated", "winterboots", "fullset"],
  ["thermal", "thick", "parka", "layered", "winterboots", "fullset"],
];
const TOP = LEVELS.length - 1;

// how many levels an activity adds or removes
const ACTIVITIES = {
  work:    { name: "University / work", change: 0 },
  walk:    { name: "Walking / cycling", change: -0.5 },
  sport:   { name: "Exercise",          change: -1.5 },
  waiting: { name: "Standing outside",  change: 1 },
};

// ---------- MODEL: learns a personal correction for different temperatures ----------
const ANCHORS = [-20, -10, 0, 10, 20];
const newProfile = () => ({ bias: [0, 0, 0, 0, 0], ratings: 0, style: {} });
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

// how strongly each anchor temperature relates to the current temperature
function weights(feels) {
  const t = clamp(feels, ANCHORS[0], ANCHORS[4]);
  return ANCHORS.map(a => Math.max(0, 1 - Math.abs(t - a) / 10));
}
const personal = (p, feels) => weights(feels).reduce((sum, w, i) => sum + w * p.bias[i], 0);
const standard = w => clamp((22 - w.feels) / 4 + ACTIVITIES[w.activity].change, 0, TOP);
const target = (p, w) => standard(w) + personal(p, w.feels);
const levelFor = (p, w) => Math.round(clamp(target(p, w), 0, TOP));

// feedback: +1 too cold, 0 just right, -1 too warm.
// Returns false if there is no warmer or lighter outfit left.
function learn(p, w, feedback) {
  const wanted = levelFor(p, w) + feedback;
  if (wanted < 0 || wanted > TOP) return false;
  // "just right" must not change anything when the outfit is already the lightest or warmest
  const error = feedback === 0 ? wanted - clamp(target(p, w), 0, TOP) : wanted - target(p, w);
  const ws = weights(w.feels);
  const norm = ws.reduce((sum, x) => sum + x * x, 0);
  ws.forEach((x, i) => { p.bias[i] = clamp(p.bias[i] + error * x / norm, -5, 5); });
  p.ratings++;
  return true;
}

// ---------- ACTION: build the outfit ----------
function outfit(p, w) {
  const wet = w.rain > 0 || w.chance >= 50;
  let keys = [...LEVELS[levelFor(p, w)]];
  if (w.activity === "sport") {
    keys = keys.map(k => k === "trousers" || k === "thin" ? "joggers" : k === "sneakers" ? "running" : k);
  }
  if (wet) {
    keys = keys.map(k => k === "lightjacket" ? "rainjacket" : k === "coat" ? "raincoat"
      : ["sandals", "sneakers", "running"].includes(k) ? "waterproof" : k);
    if (!keys.some(k => GROUPS[k].slot === "Outer")) keys.splice(1, 0, "rainshell");
  }
  return keys.map(key => {
    const g = GROUPS[key];
    return { key, slot: g.slot, icon: g.icon, name: g.items[(p.style[key] || 0) % g.items.length], options: g.items.length };
  });
}

// ---------- FIT CHECK: judge an outfit the user picked ----------
// Warmth points per garment. The points of each outfit in LEVELS add up to its level.
const WARMTH = {
  tee: 0, longsleeve: 0.5, thermal: 1,
  sweater: 1, thick: 1.75,
  rainshell: 0.5, lightjacket: 1, rainjacket: 1, coat: 1.5, raincoat: 1.5, parka: 2,
  shorts: 0, thin: 0.5, trousers: 1, joggers: 1, insulated: 1.25, layered: 1.5,
  sandals: 0, sneakers: 0.5, running: 0.5, waterproof: 0.5, boots: 1, winterboots: 1.25,
  beanie: 0.5, gloves: 1, fullset: 1.5,
};
const RAINPROOF = ["rainshell", "rainjacket", "raincoat", "parka"];

// compares the picked clothes with the level this user needs right now
function fitCheck(p, w, keys) {
  const level = levelFor(p, w);
  const diff = warmthOf(keys) - level; // minus = too cold, plus = too warm
  const wet = (w.rain > 0 || w.chance >= 50) && !keys.some(k => RAINPROOF.includes(k));
  const bare = level >= 3 ? keys.filter(k => k === "shorts" || k === "sandals").length : 0;
  // one level of difference is allowed, after that every level costs 20 points
  // getting wet or having bare legs or feet costs 30 points
  const points = 100 - 20 * Math.max(0, Math.abs(diff) - 1) - (wet ? 30 : 0) - 30 * bare;
  return { diff, wet, bare, points, score: Math.max(0, Math.round(points)) };
}

// tries every single swap with the clothes in the closet and returns the one that improves the outfit most
// picked looks like { Top: "tee", Layer: "", ... }, where "" means nothing
function bestSwap(p, w, picked, closet) {
  const check = choice => fitCheck(p, w, Object.values(choice).filter(Boolean));
  let best = { ...check(picked), slot: null };
  for (const slot of Object.keys(picked)) {
    const options = closet.filter(k => GROUPS[k].slot === slot);
    if (["Layer", "Outer", "Extras"].includes(slot)) options.push("");
    for (const key of options) {
      const result = check({ ...picked, [slot]: key });
      const closer = Math.abs(result.diff) < Math.abs(best.diff);
      if (result.points > best.points || (best.slot && result.points === best.points && closer)) best = { ...result, slot, key };
    }
  }
  return best.slot ? best : null;
}

// ---------- LEARNING FROM ANY OUTFIT, also one the user mixed on Otso ----------
const warmthOf = keys => keys.reduce((sum, k) => sum + WARMTH[k], 0);

// the level of an outfit = the suggested level + how much warmer or lighter it is than the suggestion
function levelOf(p, w, keys) {
  const suggested = outfit(p, w).map(i => i.key);
  return Math.round(clamp(levelFor(p, w) + warmthOf(keys) - warmthOf(suggested), 0, TOP));
}

// returns "learned", "known" (the rating tells nothing new) or "limit" (no warmer or lighter outfit exists)
function learnFrom(p, worn, rating) {
  const step = worn.level + rating - levelFor(p, worn.weather);
  // example: "too cold" in a T-shirt is no news when the app already suggests a parka
  if ((rating > 0 && step <= 0) || (rating < 0 && step >= 0)) return "known";
  // move at most 2 levels, so one unusual day cannot change everything
  return learn(p, worn.weather, clamp(step, -2, 2)) ? "learned" : "limit";
}
