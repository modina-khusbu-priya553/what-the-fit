const $ = id => document.getElementById(id);
const KEY = "wtf-profile-v3";

// simple line icons drawn with SVG
const svg = (body, color) => `<svg viewBox="0 0 48 48" fill="none" stroke="${color}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const SHAPES = {
  tee:      '<path d="M17 7 6 13l4 9 5-2v21h18V20l5 2 4-9-11-6c-2 5-12 5-14 0Z"/>',
  shirt:    '<path d="M17 7 8 12 4 36h7l3-16v21h20V20l3 16h7l-4-24-9-5-7 7Z"/><path d="M24 14v27"/>',
  sweater:  '<path d="M17 8 8 13 4 37h7l3-15v18h20V22l3 15h7l-4-24-9-5c-2 5-12 5-14 0Z"/><path d="M14 35h20"/>',
  jacket:   '<path d="M17 6 8 11 4 37h7l3-15v20h20V22l3 15h7l-4-26-9-5Z"/><path d="M17 6l7 9 7-9M24 15v27"/>',
  coat:     '<path d="M17 5 9 10 5 34h6l3-14-2 24h24l-2-24 3 14h6l-4-24-8-5Z"/><path d="M17 5l7 10 7-10M24 15v29M17 28h3M28 28h3"/>',
  trousers: '<path d="M14 6h20l3 36h-9l-4-24-4 24h-9Z"/><path d="M14 12h20"/>',
  shorts:   '<path d="M12 10h24l3 24H27l-3-12-3 12H9Z"/><path d="M12 16h24"/>',
  shoe:     '<path d="M5 22h11l8 8 15 3c4 1 5 4 4 8H5Z"/><path d="M5 36h38M19 25l-3 4M23 29l-3 4"/>',
  boot:     '<path d="M12 6h14v21l11 4c5 2 6 5 5 11H12Z"/><path d="M12 36h30M12 13h14"/>',
  hat:      '<path d="M9 33c0-27 30-27 30 0Z"/><path d="M7 33h34v8H7Z"/><circle cx="24" cy="9" r="4"/>',
  scarf:    '<path d="M10 10c8 6 20 6 28 0l2 9c-8 8-24 8-32 0Z"/><path d="M27 25l3 18h9l-5-20M29 36h8"/>',
};
const SKY = {
  sun:  '<circle cx="24" cy="24" r="9"/><path d="M24 4v5M24 39v5M4 24h5M39 24h5M10 10l4 4M34 34l4 4M38 10l-4 4M14 34l-4 4"/>',
  rain: '<path d="M14 30a8 8 0 0 1 1-16 11 11 0 0 1 21 3 7 7 0 0 1-1 13Z"/><path d="M17 36l-2 6M25 36l-2 6M33 36l-2 6"/>',
  snow: '<path d="M24 6v36M8 15l32 18M40 15 8 33M19 8l5 5 5-5M19 40l5-5 5 5"/>',
};

let profile = newProfile();
try {
  const saved = JSON.parse(localStorage.getItem(KEY));
  if (saved && saved.bias) profile = saved;
} catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(profile)); } catch (e) {} };

// example values, replaced as soon as live weather arrives
let weather = { temp: -2, feels: -6, rain: 0, chance: 0, activity: "work", live: false };
let shown = []; // items currently on screen, used to mark what is new

function render(markNew) {
  const level = levelFor(profile, weather);
  const items = outfit(profile, weather);
  const wet = weather.rain > 0 || weather.chance >= 50;

  $("hero").className = weather.feels < 3 ? "freezing" : weather.feels < 17 ? "cool" : "warm";
  $("sky").innerHTML = svg(SKY[wet ? (weather.temp <= 0 ? "snow" : "rain") : "sun"], "#fff");
  $("temp").textContent = weather.temp === null ? "–" : `${Math.round(weather.temp)}°`;
  $("feels").textContent = `${Math.round(weather.feels)}°`;
  $("slider").value = weather.feels;
  document.querySelectorAll("#activities button").forEach(b => b.setAttribute("aria-pressed", b.dataset.key === weather.activity));
  $("dots").innerHTML = LEVELS.map((_, i) => `<i class="${i <= level ? "on" : ""}"></i>`).join("");

  $("outfit").replaceChildren(...items.map(item => {
    const card = document.createElement("button");
    card.className = "item" + (markNew && !shown.includes(item.name) ? " changed" : "");
    card.innerHTML = `${svg(SHAPES[item.icon], "#2f3a8f")}<b>${item.name}</b><small>${item.slot}${item.options > 1 ? " · tap to swap" : ""}</small>`;
    card.disabled = item.options < 2;
    card.onclick = () => {
      profile.style[item.key] = (profile.style[item.key] || 0) + 1;
      save();
      render(true);
    };
    return card;
  }));
  shown = items.map(i => i.name);
  drawProfile();
}

// bar chart of what the model has learned at each temperature
function drawProfile() {
  const bars = ANCHORS.map((t, i) => {
    const b = profile.bias[i], h = Math.abs(b) * 10, x = 30 + i * 100;
    return `<rect x="${x}" y="${b > 0 ? 60 - h : 60}" width="50" height="${Math.max(h, 2)}" rx="4" fill="${b > 0 ? "#e0823d" : "#3f6fb5"}"/>
      <text x="${x + 25}" y="130" text-anchor="middle">${t}°</text>
      <text x="${x + 25}" y="${b < 0 ? 74 + h : 54 - h}" text-anchor="middle">${b ? (b > 0 ? "+" : "") + b.toFixed(1) : "0"}</text>`;
  }).join("");
  $("profile").innerHTML = `<svg viewBox="0 -10 510 148" font-size="13" fill="#1c2033" role="img" aria-label="Learned correction by temperature"><path d="M10 60H500" stroke="#c9ccdd"/>${bars}</svg>`;
  const here = personal(profile, weather.feels);
  const text = Math.abs(here) < 0.25 ? "you get the standard outfit" : `you dress ${Math.abs(here).toFixed(1)} level(s) ${here > 0 ? "warmer" : "lighter"} than standard`;
  $("summary").textContent = `Learned from ${profile.ratings} rating(s). At this temperature ${text}.`;
}

for (const [key, a] of Object.entries(ACTIVITIES)) {
  const b = document.createElement("button");
  b.type = "button";
  b.dataset.key = key;
  b.textContent = a.name;
  b.onclick = () => { weather.activity = key; $("message").textContent = ""; render(); };
  $("activities").append(b);
}

$("slider").oninput = () => {
  weather = { ...weather, feels: Number($("slider").value), temp: null, rain: 0, chance: 0, live: false };
  $("status").textContent = "Manual value, not live weather. Press Get weather to go back.";
  $("message").textContent = "";
  render();
};

async function getJSON(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error("HTTP " + response.status);
  return response.json();
}

async function loadWeather() {
  $("status").textContent = "Loading weather...";
  try {
    const place = await getJSON("https://geocoding-api.open-meteo.com/v1/search?count=1&name=" + encodeURIComponent($("city").value));
    if (!place.results) throw new Error("city not found");
    const { latitude, longitude, name, country } = place.results[0];
    const data = await getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,apparent_temperature,precipitation&hourly=precipitation_probability&forecast_hours=12&timezone=auto`);
    weather = {
      ...weather,
      live: true,
      temp: data.current.temperature_2m,
      feels: data.current.apparent_temperature,
      rain: data.current.precipitation,
      chance: Math.max(0, ...data.hourly.precipitation_probability),
    };
    $("status").textContent = `Live in ${name}, ${country} at ${data.current.time.slice(-5)} · precipitation chance ${weather.chance}%`;
    $("message").textContent = "";
  } catch (error) {
    weather.live = false;
    $("status").textContent = `No live weather (${error.message}). Showing values that are not live.`;
  }
  render();
}

$("search").onsubmit = event => { event.preventDefault(); loadWeather(); };

render();
loadWeather();