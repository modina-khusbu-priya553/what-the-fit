// ---------- OTSO: wears the suggestion -> you change his clothes -> he reacts ----------
// clothes that are always in the closet; suggested clothes are added to it
const CLOSET = ["tee", "thermal", "sweater", "lightjacket", "rainjacket", "parka", "shorts", "trousers", "insulated",
  "sandals", "sneakers", "winterboots", "beanie", "fullset"];
const NOTHING = { Top: "", Layer: "", Outer: "", Bottom: "", Shoes: "", Extras: "" };
let picked = { ...NOTHING };
let changedByUser = false; // true after the user has tapped clothes

const suggestedKeys = () => outfit(profile, weather).map(i => i.key);
const wornKeys = () => Object.values(picked).filter(Boolean);
const sameAsSuggested = () => suggestedKeys().join() === wornKeys().join();
const nameOf = key => GROUPS[key].items[(profile.style[key] || 0) % GROUPS[key].items.length];

function wearSuggestion() {
  picked = { ...NOTHING };
  suggestedKeys().forEach(key => { picked[GROUPS[key].slot] = key; });
  changedByUser = false;
}
function putOn(slot, key) {
  picked[slot] = key;
  changedByUser = true;
  drawFit();
}

// --- closet buttons: tap to put on, tap again to take off a layer, jacket or hat ---
for (const key of Object.keys(GROUPS)) {
  const { slot, icon } = GROUPS[key];
  const button = document.createElement("button");
  button.dataset.key = key;
  button.innerHTML = svg(SHAPES[icon], "#2f3a8f") + "<span></span>";
  button.onclick = () => {
    if (picked[slot] !== key) putOn(slot, key);
    else if (["Layer", "Outer", "Extras"].includes(slot)) putOn(slot, "");
  };
  $("closet").append(button);
}
$("back").onclick = () => { wearSuggestion(); drawFit(); };

// --- the bear, drawn from simple shapes ---
const FUR = "#c98f5a";
const COLOR = {
  tee: "#e8574f", longsleeve: "#d9738c", thermal: "#8a92b8", sweater: "#3f9b62", thick: "#8a5fb0",
  lightjacket: "#4f7fd1", coat: "#7a3f52", parka: "#2f3a8f", rainshell: "#f7dc6f", rainjacket: "#f2c230", raincoat: "#d99a1c",
  shorts: "#e0a23d", thin: "#cdb48a", trousers: "#48689c", joggers: "#7d8296", insulated: "#444a63", layered: "#353b52",
  sandals: "#8a5a2b", boots: "#7a5230", winterboots: "#5b3a22", waterproof: "#2f7d74",
};
const arms = (color, width, short) => `<path d="${short ? "M66 122 54 142M134 122l12 20" : "M66 122 42 166M134 122l24 44"}" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;
const legs = (color, width, height) => `<rect x="${84 - width / 2}" y="182" width="${width}" height="${height}" rx="6" fill="${color}"/><rect x="${116 - width / 2}" y="182" width="${width}" height="${height}" rx="6" fill="${color}"/>`;
const body = (color, grow, length) => `<rect x="${60 - grow}" y="104" width="${80 + 2 * grow}" height="${length}" rx="26" fill="${color}"/>`;

function drawBear(mood) {
  const { Top, Layer, Outer, Bottom, Shoes, Extras } = picked;
  const long = ["coat", "parka", "raincoat"].includes(Outer);
  let s = arms(FUR, 22) + legs(FUR, 26, 56) + body(FUR, 0, 90);
  s += legs(COLOR[Bottom], ["insulated", "layered"].includes(Bottom) ? 32 : 28, Bottom === "shorts" ? 24 : 48);
  s += `<rect x="62" y="168" width="76" height="28" rx="10" fill="${COLOR[Bottom]}"/>`;
  s += ["boots", "winterboots", "waterproof"].includes(Shoes) ? `<path d="M68 214h30v32H58c0-12 10-10 10-16ZM132 214h-30v32h40c0-12-10-10-10-16Z" fill="${COLOR[Shoes]}"/>`
    : ["sneakers", "running"].includes(Shoes) ? `<path d="M70 230h28v16H58c0-10 8-10 12-16ZM130 230h-28v16h40c0-10-8-10-12-16Z" fill="#fff" stroke="#666b85" stroke-width="2"/>`
    : `<path d="M60 243h38M102 243h38" stroke="${COLOR.sandals}" stroke-width="6" stroke-linecap="round"/><path d="M70 234h28M102 234h28" stroke="${COLOR.sandals}" stroke-width="4"/>`;
  s += arms(COLOR[Top], 24, Top === "tee") + body(COLOR[Top], 1, 78);
  if (Layer) s += arms(COLOR[Layer], 26) + body(COLOR[Layer], 3, 82) + '<path d="M58 150h84" stroke="#fff" stroke-width="6" stroke-dasharray="8 6"/>';
  if (Outer) s += arms(COLOR[Outer], 29) + body(COLOR[Outer], 6, long ? 102 : 86) + `<path d="M100 108v${long ? 96 : 80}" stroke="#1c2033" stroke-width="3" stroke-dasharray="5 3"/>`;
  // hands
  const hand = ["gloves", "fullset"].includes(Extras) ? "#e8574f" : FUR;
  s += `<circle cx="39" cy="172" r="13" fill="${hand}"/><circle cx="161" cy="172" r="13" fill="${hand}"/>`;
  // a small chubby body makes the big head look cute
  s = `<g transform="translate(5 37) scale(.95 .78)">${s}</g>`;

  // draws the same shape on the left and mirrored on the right
  const both = shape => shape + `<g transform="matrix(-1 0 0 1 200 0)">${shape}</g>`;
  s += both(`<circle cx="55" cy="38" r="19" fill="${FUR}"/><circle cx="55" cy="38" r="11" fill="#f3b9a5"/>`);
  s += `<ellipse cx="100" cy="80" rx="60" ry="52" fill="${FUR}"/><ellipse cx="100" cy="102" rx="21" ry="15" fill="#fbe9d3"/><ellipse cx="100" cy="95" rx="7" ry="5" fill="#3a2a22"/>`;

  // the face follows the mood
  const eyes = both('<circle cx="73" cy="84" r="9" fill="#3a2a22"/>') + '<g fill="#fff"><circle cx="70" cy="80" r="3.5"/><circle cx="124" cy="80" r="3.5"/><circle cx="76" cy="88" r="1.8"/><circle cx="130" cy="88" r="1.8"/></g>';
  const cheeks = color => both(`<ellipse cx="56" cy="101" rx="9" ry="6" fill="${color}"/>`);
  const line = 'stroke="#3a2a22" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"';
  s += {
    cold: eyes + cheeks("#9cc7f7") + both(`<path d="M64 70l12-4" ${line}/>`) + `<path d="M90 108l5-3 5 3 5-3 5 3" ${line}/>`,
    hot: eyes + cheeks("#ee7f68") + `<path d="M94 105h12v5a6 6 0 0 1-12 0Z" fill="#ee6f7c"/>` + both('<path d="M46 62c-8 11-7 17 0 17s8-6 0-17Z" fill="#6bb8f5"/>'),
    happy: both(`<path d="M64 86q9-12 18 0" ${line}/>`) + cheeks("#f59a8b") + `<path d="M91 104q4.5 6 9 0 4.5 6 9 0" ${line}/>`
      + '<path d="M168 30c-5-9-18-2-10 8l10 9 10-9c8-10-5-17-10-8Z" fill="#ef6f7c"/>',
  }[mood];
  if (Extras) s += '<path d="M50 52c4-60 96-60 100 0Z" fill="#e8574f"/><rect x="44" y="45" width="112" height="16" rx="8" fill="#fff"/><circle cx="100" cy="6" r="11" fill="#fff"/>';
  if (Extras === "fullset") s += '<rect x="60" y="121" width="80" height="17" rx="8.5" fill="#e8574f"/><rect x="114" y="128" width="17" height="38" rx="6" fill="#e8574f"/><path d="M114 156h17" stroke="#fff" stroke-width="4"/>';
  $("bear").innerHTML = `<svg viewBox="14 -8 172 246" fill="none" role="img" aria-label="Otso the bear looks ${mood}">${s}</svg>`;
}

// returns [title, text, mood, colour class]
function verdictFor({ diff, wet, bare }) {
  if (diff < -4) return ["🧊 Ice cube", "Otso is freezing!", "cold", "r1"];
  if (diff < -1) return ["🐧 Brave penguin", "Otso is still a bit cold.", "cold", "r1"];
  if (diff > 4) return ["🥔 Baked potato", "Otso is cooking!", "hot", "r-1"];
  if (diff > 1) return ["🥵 Walking sauna", "Otso is a bit too warm.", "hot", "r-1"];
  if (wet) return ["🧦 Wet sock", "Otso needs something rainproof.", "cold", "r1"];
  if (bare) return ["🦩 Frozen flamingo", "Otso has cold legs or feet.", "cold", "r1"];
  return ["😎 What a fit!", "Your own mix works. You can wear this!", "happy", "r0"];
}

function drawFit() {
  const suggested = suggestedKeys();
  const same = sameAsSuggested();
  const result = fitCheck(profile, weather, wornKeys());
  const [title, text, mood, colour] = verdictFor(result);
  $("verdict").innerHTML = `<b>${title}</b><p>${same ? "Otso is wearing today's suggestion." : text}</p>`;
  $("fit").style.width = result.score + "%";
  $("bear").className = colour;
  drawBear(mood);

  document.querySelectorAll("#closet button").forEach(b => {
    const key = b.dataset.key, worn = wornKeys().includes(key);
    b.hidden = !worn && !CLOSET.includes(key) && !suggested.includes(key);
    b.lastChild.textContent = (suggested.includes(key) ? "★ " : "") + nameOf(key);
    b.setAttribute("aria-pressed", worn);
  });
  $("back").hidden = same;
  $("wear").textContent = same ? "I'm wearing this today" : "I'm wearing my own mix today";

  const swap = mood === "happy" ? null : bestSwap(profile, weather, picked, [...new Set([...CLOSET, ...suggested])]);
  $("swap").hidden = !swap;
  if (!swap) return;
  $("swap").textContent = swap.key ? `💡 Try: ${nameOf(swap.key)}` : `💡 Take off: ${nameOf(picked[swap.slot])}`;
  $("swap").onclick = () => putOn(swap.slot, swap.key);
}

// Otso follows the suggestion until the user changes his clothes.
// While the slider is used he keeps his clothes, so you can see him react to other weather.
const drawWithDiary = render;
render = (...args) => {
  drawWithDiary(...args);
  if (weather.live && !changedByUser) wearSuggestion();
  drawFit();
};
wearSuggestion();
drawFit();
