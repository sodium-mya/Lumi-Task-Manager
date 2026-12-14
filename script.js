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

  const colorPick = document.createElement("input");
  colorPick.type = "color";
  colorPick.value = cat.color;
  colorPick.title = "Change colour";
  colorPick.onchange = function () {
    cat.color = colorPick.value;
    save();
    render();
  };

  const remove = document.createElement("button");
  remove.className = "remove";
  remove.textContent = "×";
  remove.title = "Delete category";
  remove.onclick = function () {
    if (confirm('Delete "' + cat.name + '" and all its tasks on every day?')) {
      deleteCategory(cat);
    }
  };

  pill.append(name, count, colorPick, remove);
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
function render() {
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

render();
