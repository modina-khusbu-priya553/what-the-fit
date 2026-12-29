// ---------- WEEKLY DIARY: wear -> rate -> store -> suggest ----------
const RATING = { "1": "Too cold", "0": "Just right", "-1": "Too warm" };
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const toDate = text => new Date(text + "T12:00");
const nice = text => toDate(text).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
const monday = d => { const m = new Date(d); m.setHours(12, 0, 0, 0); m.setDate(m.getDate() - (m.getDay() + 6) % 7); return m; };
let week = monday(new Date());

function checkData() {
  profile.log = profile.log || [];          // every rated outfit
  profile.pending = profile.pending || null; // outfit being worn, not rated yet
}
checkData();

// --- page elements ---
const wearBox = document.createElement("div");
wearBox.innerHTML = `
  <div id="wearStep">
    <button id="wear">I'm wearing this today</button>
    <span id="liveOnly" class="note">Only live weather can be saved in the diary.</span>
  </div>
  <p id="worn"></p>
  <button id="cancel" class="link">Cancel</button>`;
$("feedback").before(wearBox);

const memory = document.createElement("p");
memory.className = "note";
$("outfit").after(memory);

const diary = document.createElement("section");
diary.innerHTML = `
  <h2>My week</h2>
  <div class="weeknav"><button id="prev" class="link">Previous</button><b id="weekName"></b><button id="next" class="link">Next</button></div>
  <div id="days"></div>
  <p id="weekSummary"></p>
  <button id="export" class="link">Download my data</button>`;
$("profile").closest("section").before(diary);

// --- 1. wear what Otso is wearing: the suggestion or your own mix ---
$("wear").onclick = () => {
  if (!weather.live) return; // slider and example values are never stored
  profile.pending = {
    date: iso(new Date()),
    weather: { ...weather },
    level: levelOf(profile, weather, wornKeys()),
    items: wornKeys().map(nameOf),
  };
  save();
  $("message").textContent = "Come back and tap one after you have been outside.";
  drawDiary();
};

$("cancel").onclick = () => { profile.pending = null; save(); $("message").textContent = ""; drawDiary(); };

// --- 2. rate it, 3. store it, 4. learn from it ---
document.querySelectorAll("#feedback button").forEach(button => {
  button.onclick = () => {
    const worn = profile.pending;
    if (!worn) return;
    const rating = Number(button.dataset.fb);
    const result = learnFrom(profile, worn, rating);
    profile.log.push({ ...worn, rating });
    profile.pending = null;
    week = monday(toDate(worn.date));
    save();
    changedByUser = false; // Otso puts on the new suggestion
    render(true);
    drawDiary();
    $("message").textContent = {
      learned: "Thanks! I learned from this. Otso is wearing your new suggestion.",
      known: "Saved. My suggestion already matches this.",
      limit: "Saved. There is no further outfit in that direction.",
    }[result];
  };
});

// --- remember similar days ---
function showMemory() {
  const similar = profile.log.filter(e => e.weather.activity === weather.activity && Math.abs(e.weather.feels - weather.feels) <= 3);
  const last = similar[similar.length - 1];
  memory.textContent = last
    ? `Similar weather on ${nice(last.date)}: you wore ${last.items.join(", ")} and rated it "${RATING[last.rating]}".`
    : "";
}
const drawMain = render;
render = (...args) => {
  drawMain(...args);
  showMemory();
  $("wear").disabled = !weather.live;
  $("liveOnly").hidden = weather.live;
};

// --- weekly view ---
const comfort = list => Math.round(100 * list.filter(e => e.rating === 0).length / list.length);

function drawDiary() {
  const worn = profile.pending;
  $("wearStep").hidden = !!worn;
  $("feedback").hidden = $("cancel").hidden = !worn;
  $("worn").textContent = worn
    ? `You wore on ${nice(worn.date)}: ${worn.items.join(", ")}. How did it feel?`
    : "";

  const dates = [...Array(7)].map((_, i) => { const d = new Date(week); d.setDate(d.getDate() + i); return iso(d); });
  $("weekName").textContent = `${nice(dates[0])} to ${nice(dates[6])}`;
  $("days").innerHTML = dates.map(date => {
    const entries = profile.log.filter(e => e.date === date).map(e =>
      `<div class="entry r${e.rating}" title="${e.items.join(", ")}">${Math.round(e.weather.feels)}°<br>${RATING[e.rating]}</div>`).join("");
    return `<div class="day"><b>${nice(date).split(" ").slice(0, 2).join(" ")}</b>${entries || "<small>No rating</small>"}</div>`;
  }).join("");

  const thisWeek = profile.log.filter(e => dates.includes(e.date));
  $("weekSummary").textContent = thisWeek.length
    ? `${thisWeek.length} outfit(s) rated this week, ${comfort(thisWeek)}% just right.`
    : "Nothing rated this week yet.";

  // adaptability: share of "just right" ratings in each week, from real ratings only
  const weeks = {};
  profile.log.forEach(e => (weeks[iso(monday(toDate(e.date)))] ||= []).push(e));
  const rows = Object.keys(weeks).sort().map(w =>
    `<tr><td>${nice(w)}</td><td>${weeks[w].length}</td><td>${comfort(weeks[w])}%</td><td style="width:45%"><div class="bar" style="width:${comfort(weeks[w])}%"></div></td></tr>`).join("");
  $("results").innerHTML = rows
    ? `<table><tr><th>Week starting</th><th>Ratings</th><th>Just right</th><th></th></tr>${rows}</table>
       <p class="note">Based only on ratings saved in this browser. A rising share suggests the suggestions fit you better.</p>`
    : `<p class="note">No ratings yet. Wear a suggestion and rate it to see your results.</p>`;
}

$("prev").onclick = () => { week.setDate(week.getDate() - 7); drawDiary(); };
$("next").onclick = () => { week.setDate(week.getDate() + 7); drawDiary(); };

// --- download everything as a spreadsheet file ---
$("export").onclick = () => {
  const lines = ["date,feels_like,activity,level_worn,rating,outfit",
    ...profile.log.map(e => `${e.date},${e.weather.feels},${e.weather.activity},${e.level},${RATING[e.rating]},"${e.items.join("; ")}"`)];
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
  link.download = "what-the-fit-data.csv";
  link.click();
};

$("reset").onclick = () => {
  if (!confirm("Delete all your ratings, diary and learning?")) return;
  profile = newProfile();
  checkData();
  save();
  changedByUser = false;
  render();
  drawDiary();
  $("message").textContent = "All data deleted.";
};

render();
drawDiary();