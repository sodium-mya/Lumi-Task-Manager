// ---------- setup ----------
const STORAGE_KEY = "planner-data";
const COLORS = ["#7aa2f7", "#f7768e", "#9ece6a", "#e0af68", "#bb9af7", "#7dcfff"];
const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

let data = loadData();
let currentDate = toKey(new Date());

const columnsEl = document.getElementById("columns");
const titleEl = document.getElementById("date-title");

// ---------- saving and loading ----------
function loadData() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    return JSON.parse(saved);
  }
  // first time opening the app
  return {
    categories: [
      { id: "acad", name: "Academic", color: COLORS[0] },
      { id: "nonacad", name: "Non acad", color: COLORS[1] },
      { id: "self", name: "Self work", color: COLORS[2] }
    ],
    days: {}
  };
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  saveToCloud();
}

// ---------- dates ----------
function pad(n) {
  return String(n).padStart(2, "0");
}

// turns a Date into "2026-12-14"
function toKey(d) {
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}

function fromKey(key) {
  const parts = key.split("-").map(Number);
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

function moveDay(n) {
  const d = fromKey(currentDate);
  d.setDate(d.getDate() + n);
  currentDate = toKey(d);
  render();
}

function titleText() {
  const d = fromKey(currentDate);
  const short = pad(d.getDate()) + "/" + pad(d.getMonth() + 1) + "/" + String(d.getFullYear()).slice(2);
  const text = short + " " + DAY_NAMES[d.getDay()];
  if (currentDate === toKey(new Date())) {
    return "TODAY " + text;
  }
  return text;
}

// ---------- tasks ----------
function todaysList() {
  if (!data.days[currentDate]) {
    data.days[currentDate] = [];
  }
  return data.days[currentDate];
}

// unmarked tasks (null) count as 5
function urgencyOf(task) {
  return task.urgency ?? 5;
}

// not done first, then highest urgency first
function sortTasks(list) {
  return list.slice().sort(function (a, b) {
    return a.done - b.done || urgencyOf(b) - urgencyOf(a);
  });
}

function urgencyColor(u) {
  if (u === null) return "#3a3f4b";
  if (u <= 3) return "#4cc9a4";
  if (u <= 6) return "#e5c07b";
  if (u <= 8) return "#f0903c";
  return "#f0556a";
}

// "finish report !8" -> text "finish report", urgency 8
function addTask(list, text, categoryId) {
  let urgency = null;
  const match = text.match(/\s*!(\d+)\s*$/);
  if (match) {
    const n = Number(match[1]);
    if (n >= 1 && n <= 10) {
      urgency = n;
      text = text.replace(match[0], "");
    }
  }
  text = text.trim();
  if (text === "") return;

  list.push({
    id: Date.now() + Math.random(),
    text: text,
    done: false,
    description: "",
    urgency: urgency,
    categoryId: categoryId,
    children: []
  });
  save();
  render();
}

function askUrgency(task) {
  const answer = prompt("Urgency from 1 to 10 (leave empty to clear):", task.urgency ?? "");
  if (answer === null) return; // pressed cancel
  const n = Number(answer);
  if (answer.trim() === "") {
    task.urgency = null;
  } else if (n >= 1 && n <= 10) {
    task.urgency = Math.round(n);
  } else {
    return;
  }
  save();
  render();
}

// builds one task, and calls itself for each subtask
function makeTask(task, siblings) {
  const li = document.createElement("li");
  li.className = "task" + (task.done ? " done" : "");
  li.style.borderLeftColor = urgencyColor(task.urgency);

  const row = document.createElement("div");
  row.className = "row";

  const box = document.createElement("input");
  box.type = "checkbox";
  box.checked = task.done;
  box.onchange = function () {
    task.done = box.checked;
    save();
    render();
  };

  const text = document.createElement("span");
  text.className = "text";
  text.textContent = task.text;

  const badge = document.createElement("button");
  badge.className = "badge";
  badge.textContent = task.urgency ?? "-";
  badge.title = "Set urgency";
  badge.onclick = function () {
    askUrgency(task);
  };

  const subBtn = document.createElement("button");
  subBtn.textContent = "+";
  subBtn.title = "Add subtask";
  subBtn.onclick = function () {
    const sub = prompt("Subtask:");
    if (sub) {
      addTask(task.children, sub, task.categoryId);
    }
  };

  const delBtn = document.createElement("button");
  delBtn.textContent = "×";
  delBtn.title = "Delete task";
  delBtn.onclick = function () {
    siblings.splice(siblings.indexOf(task), 1);
    save();
    render();
  };

  row.append(box, text, badge, subBtn, delBtn);
  li.appendChild(row);
  if (task.description) {
    li.appendChild(el("div", "desc", task.description));
  }

  if (task.children.length > 0) {
    const ul = document.createElement("ul");
    sortTasks(task.children).forEach(function (child) {
      ul.appendChild(makeTask(child, task.children));
    });
    li.appendChild(ul);
  }
  return li;
}

// ---------- categories ----------
function makeColumn(cat) {
  const list = todaysList();
  const mine = list.filter(function (t) {
    return t.categoryId === cat.id;
  });
  const doneCount = mine.filter(function (t) {
    return t.done;
  }).length;

  const col = document.createElement("section");
  col.className = "column";

  // pill header
  const pill = document.createElement("div");
  pill.className = "pill";
  pill.style.background = cat.color;

  const name = document.createElement("span");
  name.className = "name";
  name.textContent = cat.name;
  name.title = "Click to rename";
  name.onclick = function () {
    const newName = prompt("Rename category:", cat.name);
    if (newName && newName.trim()) {
      cat.name = newName.trim();
      save();
      render();
    }
  };

  const count = document.createElement("span");
  count.className = "count";
  count.textContent = doneCount + "/" + mine.length;

  const remove = document.createElement("button");
  remove.className = "remove";
  remove.textContent = "×";
  remove.title = "Delete category";
  remove.onclick = function () {
    if (confirm('Delete "' + cat.name + '" and all its tasks on every day?')) {
      deleteCategory(cat);
    }
  };

  pill.append(name, count, remove);
  col.appendChild(pill);

  // tasks
  const ul = document.createElement("ul");
  sortTasks(mine).forEach(function (task) {
    ul.appendChild(makeTask(task, list));
  });
  col.appendChild(ul);

  // input box
  const form = document.createElement("form");
  form.className = "add-task";
  const input = document.createElement("input");
  input.placeholder = "Add a task (end with !8 to set urgency)";
  form.appendChild(input);
  form.onsubmit = function (e) {
    e.preventDefault();
    addTask(list, input.value, cat.id);
  };
  col.appendChild(form);

  return col;
}

function deleteCategory(cat) {
  data.categories = data.categories.filter(function (c) {
    return c.id !== cat.id;
  });
  for (const key in data.days) {
    data.days[key] = data.days[key].filter(function (t) {
      return t.categoryId !== cat.id;
    });
  }
  save();
  render();
}

function addCategory() {
  const name = prompt("Category name:");
  if (!name || !name.trim()) return;
  data.categories.push({
    id: "c" + Date.now(),
    name: name.trim(),
    color: COLORS[data.categories.length % COLORS.length]
  });
  save();
  render();
}

// ---------- drawing everything ----------
function renderDay() {
  titleEl.textContent = titleText();
  columnsEl.innerHTML = "";

  data.categories.forEach(function (cat) {
    columnsEl.appendChild(makeColumn(cat));
  });

  const addBtn = document.createElement("button");
  addBtn.className = "add-category";
  addBtn.textContent = "+ New category";
  addBtn.onclick = addCategory;
  columnsEl.appendChild(addBtn);
}

// ---------- buttons at the top ----------
document.getElementById("prev").onclick = function () {
  moveDay(-1);
};
document.getElementById("next").onclick = function () {
  moveDay(1);
};
document.getElementById("today-btn").onclick = function () {
  currentDate = toKey(new Date());
  render();
};

// ================= home, month, year, search =================
let view = "home";
let searchQuery = "";
let shownYear = new Date().getFullYear();
let shownMonth = new Date().getMonth();
let user = null;

const dayViewEl = document.getElementById("dayView");
const pageEl = document.getElementById("page");
const sidebar = document.getElementById("sidebar");

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}

function flatten(list, out) {
  list.forEach(function (t) {
    out.push(t);
    flatten(t.children, out);
  });
  return out;
}

function keyFor(offset) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return toKey(d);
}

function openDay(key) {
  currentDate = key;
  view = "day";
  render();
}

function categoryOf(id) {
  return data.categories.find(function (c) {
    return c.id === id;
  });
}

function monthStats(y, m) {
  let done = 0;
  let total = 0;
  for (const key in data.days) {
    const d = fromKey(key);
    if (d.getFullYear() === y && d.getMonth() === m) {
      const all = flatten(data.days[key], []);
      total += all.length;
      done += all.filter(function (t) {
        return t.done;
      }).length;
    }
  }
  return { done: done, total: total };
}

function monthCard(y, m) {
  const s = monthStats(y, m);
  const pct = s.total ? Math.round((100 * s.done) / s.total) : 0;
  const card = el("button", "card month");
  card.appendChild(el("h3", "", new Date(y, m, 1).toLocaleString("en", { month: "long" }) + " " + y));
  card.appendChild(el("p", "", s.done + "/" + s.total + " done"));
  const bar = el("div", "bar");
  const fill = el("div");
  fill.style.width = pct + "%";
  bar.appendChild(fill);
  card.appendChild(bar);
  card.onclick = function () {
    shownYear = y;
    shownMonth = m;
    view = "month";
    render();
  };
  return card;
}

function taskLine(task, key, showDate) {
  const line = el("div", "line");
  const cat = categoryOf(task.categoryId);
  const dot = el("span", "dot");
  dot.style.background = cat ? cat.color : "#3a3f4b";
  line.append(dot, el("span", "t" + (task.done ? " done-text" : ""), task.text));
  if (showDate) line.appendChild(el("span", "when", key.slice(5)));
  if (task.urgency !== null) line.appendChild(el("span", "num", task.urgency));
  return line;
}

function previewCard(title, key, cls) {
  const card = el("button", "card preview " + (cls || ""));
  card.appendChild(el("h3", "", title));
  const tasks = sortTasks(data.days[key] || []).slice(0, 6);
  tasks.forEach(function (t) {
    card.appendChild(taskLine(t, key, false));
  });
  if (tasks.length === 0) card.appendChild(el("p", "empty", "Nothing planned. Tap to add."));
  card.onclick = function () {
    openDay(key);
  };
  return card;
}

// every unfinished task with urgency 8 or more, on any day
function urgentCard() {
  const found = [];
  for (const key in data.days) {
    flatten(data.days[key], []).forEach(function (t) {
      if (!t.done && t.urgency >= 8) found.push({ task: t, key: key });
    });
  }
  found.sort(function (a, b) {
    return b.task.urgency - a.task.urgency || a.key.localeCompare(b.key);
  });
  const card = el("div", "card preview");
  card.appendChild(el("h3", "", "Urgent"));
  found.slice(0, 6).forEach(function (f) {
    const line = taskLine(f.task, f.key, true);
    line.onclick = function () {
      openDay(f.key);
    };
    card.appendChild(line);
  });
  if (found.length === 0) card.appendChild(el("p", "empty", "Nothing urgent."));
  return card;
}

function renderHome() {
  const now = new Date();
  pageEl.innerHTML = "";
  const home = el("div", "home");

  const months = el("div", "months");
  for (let i = 0; i < 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.appendChild(monthCard(d.getFullYear(), d.getMonth()));
  }

  const right = el("div", "right");
  right.appendChild(previewCard("TODAY", keyFor(0), "big"));
  const row = el("div", "three");
  row.append(previewCard("Yesterday", keyFor(-1)), previewCard("Tomorrow", keyFor(1)), urgentCard());
  right.appendChild(row);
  const panda = el("img", "panda");
  panda.src = "panda.png";
  panda.alt = "You can do it!";
  right.appendChild(panda);
  
  home.append(months, right);
  pageEl.appendChild(home);
}

function navBar(text, onPrev, onNext) {
  const bar = el("div", "navbar");
  const prev = el("button", "", "\u2190");
  const next = el("button", "", "\u2192");
  prev.onclick = onPrev;
  next.onclick = onNext;
  bar.append(prev, el("h1", "", text), next);
  return bar;
}

// TODO: month layout still to be designed, this is just a grid of days for now
function renderMonth() {
  pageEl.innerHTML = "";
  const title = new Date(shownYear, shownMonth, 1).toLocaleString("en", { month: "long", year: "numeric" });
  pageEl.appendChild(navBar(title, function () {
    shownMonth--;
    if (shownMonth < 0) { shownMonth = 11; shownYear--; }
    render();
  }, function () {
    shownMonth++;
    if (shownMonth > 11) { shownMonth = 0; shownYear++; }
    render();
  }));

  const grid = el("div", "grid");
  const days = new Date(shownYear, shownMonth + 1, 0).getDate();
  for (let d = 1; d <= days; d++) {
    const key = shownYear + "-" + pad(shownMonth + 1) + "-" + pad(d);
    const all = flatten(data.days[key] || [], []);
    const done = all.filter(function (t) { return t.done; }).length;
    const card = el("button", "card day");
    card.append(el("h3", "", String(d)), el("p", "", all.length ? done + "/" + all.length : "-"));
    card.onclick = function () {
      openDay(key);
    };
    grid.appendChild(card);
  }
  pageEl.appendChild(grid);
}

function renderYear() {
  pageEl.innerHTML = "";
  pageEl.appendChild(navBar(String(shownYear), function () {
    shownYear--;
    render();
  }, function () {
    shownYear++;
    render();
  }));
  const grid = el("div", "grid");
  for (let m = 0; m < 12; m++) grid.appendChild(monthCard(shownYear, m));
  pageEl.appendChild(grid);
}

function renderYears() {
  const years = [new Date().getFullYear()];
  for (const key in data.days) {
    const y = Number(key.slice(0, 4));
    if (years.indexOf(y) === -1) years.push(y);
  }
  years.sort(function (a, b) { return b - a; });
  pageEl.innerHTML = "";
  pageEl.appendChild(el("h1", "", "All years"));
  const grid = el("div", "grid");
  years.forEach(function (y) {
    const card = el("button", "card day", String(y));
    card.onclick = function () {
      shownYear = y;
      view = "year";
      render();
    };
    grid.appendChild(card);
  });
  pageEl.appendChild(grid);
}

function renderSearch() {
  const q = searchQuery.toLowerCase();
  pageEl.innerHTML = "";
  pageEl.appendChild(el("h1", "", 'Results for "' + searchQuery + '"'));
  let count = 0;
  Object.keys(data.days).sort().reverse().forEach(function (key) {
    flatten(data.days[key], []).forEach(function (t) {
      const hay = (t.text + " " + (t.description || "")).toLowerCase();
      if (hay.indexOf(q) === -1 || count >= 50) return;
      count++;
      const card = el("button", "card result");
      card.appendChild(taskLine(t, key, false));
      const cat = categoryOf(t.categoryId);
      card.appendChild(el("p", "", key + (cat ? "  |  " + cat.name : "")));
      card.onclick = function () {
        openDay(key);
      };
      pageEl.appendChild(card);
    });
  });
  if (count === 0) pageEl.appendChild(el("p", "empty", "No tasks match."));
}

// decides which screen to draw
function render() {
  const inDay = view === "day";
  dayViewEl.hidden = !inDay;
  pageEl.hidden = inDay;
  if (view === "day") renderDay();
  else if (view === "month") renderMonth();
  else if (view === "year") renderYear();
  else if (view === "years") renderYears();
  else if (view === "search") renderSearch();
  else renderHome();
}

// ================= top bar, side menu, search =================
document.getElementById("menu-btn").onclick = function () {
  sidebar.classList.toggle("open");
};

document.getElementById("brand").onclick = function () {
  view = "home";
  render();
};

document.getElementById("search").oninput = function () {
  searchQuery = this.value.trim();
  view = searchQuery ? "search" : "home";
  render();
};

document.querySelectorAll("#sidebar [data-go]").forEach(function (b) {
  b.onclick = function () {
    const go = b.dataset.go;
    sidebar.classList.remove("open");
    if (go === "account") return accountClick();
    if (go === "today") currentDate = toKey(new Date());
    if (go === "today") view = "day";
    else if (go === "year") { shownYear = new Date().getFullYear(); view = "year"; }
    else view = go;
    render();
  };
});

// ================= plus button =================
const taskModal = document.getElementById("taskModal");
const urgSel = document.getElementById("t-urgency");
for (let i = 1; i <= 10; i++) urgSel.add(new Option(i, i));

document.getElementById("fab").onclick = function () {
  const catSel = document.getElementById("t-category");
  catSel.innerHTML = "";
  data.categories.forEach(function (c) {
    catSel.add(new Option(c.name, c.id));
  });
  document.getElementById("t-date").value = view === "day" ? currentDate : toKey(new Date());
  taskModal.showModal();
};

document.getElementById("t-cancel").onclick = function () {
  taskModal.close();
};

document.getElementById("taskForm").onsubmit = function (e) {
  e.preventDefault();
  const key = document.getElementById("t-date").value;
  if (!data.days[key]) data.days[key] = [];
  data.days[key].push({
    id: Date.now() + Math.random(),
    text: document.getElementById("t-name").value.trim(),
    description: document.getElementById("t-desc").value.trim(),
    done: false,
    urgency: urgSel.value === "" ? null : Number(urgSel.value),
    categoryId: document.getElementById("t-category").value,
    children: []
  });
  save();
  taskModal.close();
  this.reset();
  render();
};

// ================= login and cloud saving =================
let auth = null;
let db = null;
let cloudReady = false;

const loginModal = document.getElementById("loginModal");
const loginError = document.getElementById("l-error");

if (typeof firebase !== "undefined" && typeof firebaseConfig !== "undefined" && firebaseConfig.apiKey) {
  firebase.initializeApp(firebaseConfig);
  auth = firebase.auth();
  db = firebase.firestore();
  cloudReady = true;
  auth.onAuthStateChanged(function (u) {
    user = u;
    updateProfile();
    if (u) loadFromCloud();
  });
}

function updateProfile() {
  document.getElementById("profile-btn").textContent = user ? user.email[0].toUpperCase() : "?";
  document.getElementById("account-link").textContent = user ? "Log out" : "Log in";
}

function saveToCloud() {
  if (!user) return;
  db.collection("users").doc(user.uid).set({ json: JSON.stringify(data) });
}

function loadFromCloud() {
  db.collection("users").doc(user.uid).get().then(function (doc) {
    if (doc.exists) {
      data = JSON.parse(doc.data().json);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      render();
    } else {
      saveToCloud(); // new account, upload what is on this device
    }
  });
}

function accountClick() {
  if (user) {
    if (confirm("Log out of " + user.email + "?")) auth.signOut();
  } else {
    loginError.textContent = cloudReady ? "" : "Add your Firebase keys in firebase-config.js to turn on login.";
    loginModal.showModal();
  }
}

function authAction(isNew) {
  if (!cloudReady) return;
  const email = document.getElementById("l-email").value;
  const pass = document.getElementById("l-pass").value;
  const request = isNew
    ? auth.createUserWithEmailAndPassword(email, pass)
    : auth.signInWithEmailAndPassword(email, pass);
  request.then(function () {
    loginModal.close();
  }).catch(function (err) {
    loginError.textContent = err.message;
  });
}

document.getElementById("profile-btn").onclick = accountClick;
document.getElementById("l-cancel").onclick = function () {
  loginModal.close();
};
document.getElementById("l-signup").onclick = function () {
  authAction(true);
};
document.getElementById("loginForm").onsubmit = function (e) {
  e.preventDefault();
  authAction(false);
};

updateProfile();
render();

// ================= falling snow =================
function makeSnow() {
  for (let i = 0; i < 40; i++) {
    const flake = document.createElement("div");
    flake.className = "flake";

    const size = 2 + Math.random() * 4;
    const duration = 8 + Math.random() * 10;

    flake.style.left = Math.random() * 100 + "vw";
    flake.style.width = size + "px";
    flake.style.height = size + "px";
    flake.style.opacity = 0.3 + Math.random() * 0.6;
    flake.style.animationDuration = duration + "s";
    flake.style.animationDelay = -Math.random() * duration + "s";

    document.body.appendChild(flake);
  }
}

makeSnow();
