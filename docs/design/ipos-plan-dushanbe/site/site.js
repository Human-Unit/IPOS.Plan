const groups = [
  { title: "Рабочее пространство", pages: [
    ["agent", "Агент", "Запросы к активному плану"],
    ["plans", "Контент-планы", "Библиотека, поиск и сроки"],
    ["editor", "Редактор плана", "Документ, структура и свойства брифа"],
    ["review", "Согласование", "Проверка материала в редакторе"],
  ] },
  { title: "Редакция", pages: [
    ["calendar", "Календарь", "Дедлайны и запланированные публикации"],
    ["board", "Доска производства", "Шесть этапов работы над материалами"],
    ["analytics", "Аналитика редакции", "Этапы, сроки и активность"],
  ] },
  { title: "Команда", pages: [
    ["team", "Активисты", "Справочник участников"],
    ["person", "Профиль участника", "Назначенные задачи и локальные заметки"],
    ["workload", "Нагрузка команды", "Распределение задач и сроков"],
  ] },
  { title: "Доступ и просмотр", pages: [
    ["login", "Вход в админку", "Форма доступа администратора"],
    ["admin", "Админка", "Локальные планы и переход в редактор"],
    ["snapshot", "Общий снимок", "Ссылка на снимок плана"],
    ["published", "Опубликованный план", "Публичная версия документа"],
    ["recovery", "Ошибка приложения", "Повторное открытие рабочей области"],
  ] },
];

const query = new URLSearchParams(location.search);
const previewTheme = query.get("theme");
const validTheme = (theme) => theme === "light" || theme === "dark";
const main = document.querySelector("#main");
const header = document.querySelector("#header");
const dialog = document.querySelector("#dialog");

function demoIndex(key, collection) {
  const index = Number(query.get(key));
  return Number.isInteger(index) && Object.hasOwn(collection, index) ? index : 0;
}

const screens = {
  map: () => siteMap(groups),
  agent: agentScreen,
  plans: plansScreen,
  editor: () => editorScreen(demoIndex("plan", demoPlans), query.get("task"), false),
  review: () => editorScreen(0, "cover", true),
  team: teamScreen,
  person: () => personScreen(demoIndex("person", demoPeople)),
  workload: workloadScreen,
  calendar: calendarScreen,
  board: boardScreen,
  analytics: analyticsScreen,
  login: loginScreen,
  admin: () => plansScreen(true),
  snapshot: () => viewerScreen(false, selectedPlan),
  published: () => viewerScreen(true, selectedPlan),
  recovery: recoveryScreen,
};

const requested = query.get("screen") ?? "map";
const screen = Object.hasOwn(screens, requested) ? requested : "recovery";
const selectedPlan = screen === "review" ? 0 : demoIndex("plan", demoPlans);
const reader = ["snapshot", "published", "login"].includes(screen);
const isEditorial = ["calendar", "board", "analytics"].includes(screen);
const labels = new Map(groups.flatMap(({ pages }) => pages.map(([id, label]) => [id, label])));
const active = isEditorial ? "board"
  : ["person", "workload"].includes(screen) ? "team"
    : ["editor", "review"].includes(screen) ? "plans" : screen;

function refTheme() {
  try {
    const saved = sessionStorage.getItem("ipos-reference-theme");
    return validTheme(saved) ? saved : "light";
  } catch {
    return "light";
  }
}

function navLink(id, label, current) {
  return `<a href="${url(id)}" ${id === current ? 'aria-current="page"' : ""}>${label}</a>`;
}

header.classList.toggle("reader-header", reader);
header.innerHTML = `
  <a class="identity" href="${url(reader ? "map" : "plans")}">
    <img class="emblem" src="../student-council-emblem.svg" alt="" width="34" height="42">
    <span><span class="wordmark">IPOS<span>.</span>Plan</span><span class="affiliation">Студенческий совет · МГУ в Душанбе</span></span>
  </a>
  ${reader ? "" : `<nav class="navigation" aria-label="Рабочее пространство">
    ${[["agent", "Агент"], ["plans", "Планы"], ["board", "Редакция"], ["team", "Команда"], [screen === "admin" ? "admin" : "login", "Админка"]]
      .map(([id, label]) => navLink(id, label, active)).join("")}
  </nav>`}
  <div class="theme-switch" role="group" aria-label="Оформление">
    <button type="button" data-theme-choice="light" aria-label="Светлая тема">${icon("sun")}</button>
    <button type="button" data-theme-choice="dark" aria-label="Тёмная тема">${icon("moon")}</button>
  </div>`;

main.innerHTML = (isEditorial ? `<nav class="editorial-nav" aria-label="Редакция">
  ${[["board", "Доска"], ["calendar", "Календарь"], ["analytics", "Аналитика"]].map(([id, label]) => navLink(id, label, screen)).join("")}
</nav>` : "") + screens[screen]();
document.title = `${labels.get(screen) ?? "Дизайн сайта"} · IPOS.Plan`;

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  header.querySelectorAll("[data-theme-choice]").forEach((choice) => {
    choice.setAttribute("aria-pressed", String(choice.dataset.themeChoice === theme));
  });
}

applyTheme(validTheme(previewTheme) ? previewTheme : refTheme());
header.querySelector(".theme-switch").addEventListener("click", (event) => {
  const choice = event.target.closest("[data-theme-choice]");
  if (!choice) return;
  const theme = choice.dataset.themeChoice;
  applyTheme(theme);
  try { sessionStorage.setItem("ipos-reference-theme", theme); } catch { /* Local preview still updates. */ }
});

function filterItems() {
  const filters = Array.from(main.querySelectorAll("[data-filter]"))
    .filter(({ dataset, value }) => value.trim() && !["editor-status", "owner"].includes(dataset.filter));
  const items = Array.from(main.querySelectorAll("[data-item]"));
  items.forEach((item) => {
    const searchText = `${item.textContent} ${item.dataset.search ?? ""}`.toLocaleLowerCase("ru");
    item.hidden = filters.some(({ dataset, value }) => dataset.filter === "search"
      ? !searchText.includes(value.trim().toLocaleLowerCase("ru"))
      : item.dataset[dataset.filter] !== value);
  });
  const count = items.filter((item) => !item.hidden).length;
  const counter = main.querySelector("[data-count]");
  const empty = main.querySelector("[data-empty]");
  if (counter) counter.textContent = count;
  if (empty) empty.hidden = count > 0;
  main.querySelectorAll(".board-column").forEach((column) => {
    const remaining = column.querySelectorAll("[data-item]:not([hidden])").length;
    column.querySelector("[data-stage-count]").textContent = remaining;
    column.querySelector("[data-stage-empty]").hidden = remaining > 0;
  });
}

main.addEventListener("input", (event) => {
  if (event.target.matches("[data-filter]")) filterItems();
});

function showDialog(title, content) {
  dialog.querySelector("#dialog-title").textContent = title;
  dialog.querySelector("#dialog-content").innerHTML = content;
  dialog.showModal();
}

const exampleDialogs = {
  "new-plan": ["Новый план", "В рабочей версии здесь создаётся локальный черновик.", action("Открыть пример редактора", "editor", "arrow", true)],
  import: ["Импорт JSON", "Импорт добавляет план из файла в библиотеку. Здесь показан переход к примеру редактора.", action("Открыть пример", "editor")],
  "add-person": ["Новый участник", "Профиль содержит имя, роль, статус и локальные заметки.", action("Открыть демопрофиль", "person")],
  "edit-person": ["Редактирование профиля", "В макете показана структура профиля и связанных заданий.", action("К справочнику", "team")],
  "add-task": ["Новая задача", "Бриф задачи объединяет название, срок, ответственного и статус.", action("Посмотреть пример брифа", "review")],
  share: ["Поделиться планом", "Общий снимок фиксирует содержание плана и открывается для чтения по ссылке.", action("Открыть снимок", "snapshot&plan=" + selectedPlan, "link", true)],
  publish: ["Публичная публикация", "Опубликованный план открывается по отдельной ссылке. В макете доступно демо страницы.", action("Открыть публикацию", "published&plan=" + selectedPlan, "globe", true)],
};

main.addEventListener("click", (event) => {
  const command = event.target.closest("[data-command]")?.dataset.command;
  if (!command) return;
  if (command === "print") {
    window.print();
    return;
  }
  if (command === "approve" || command === "revision") {
    const panel = main.querySelector(".review-content");
    const feedback = main.querySelector("#editor-feedback");
    const revision = command === "revision";
    const comment = panel.querySelector("textarea");
    if (revision && !comment.value.trim()) {
      comment.setCustomValidity("Укажите, что нужно доработать.");
      comment.reportValidity();
      return;
    }
    panel.querySelector(".status").outerHTML = mark(revision ? "На доработке" : "Согласовано", revision ? "review" : "success");
    feedback.hidden = false;
    feedback.textContent = "Статус изменён в макете.";
    return;
  }
  if (Object.hasOwn(exampleDialogs, command)) {
    const [title, copy, link] = exampleDialogs[command];
    showDialog(title, `<p class="muted">${copy}</p>${link}`);
  }
});

main.querySelector(".review-content textarea")?.addEventListener("input", (event) => event.target.setCustomValidity(""));

if (screen === "agent") {
  const command = main.querySelector("#agent-command");
  const chosen = main.querySelector("#agent-plan");
  const response = main.querySelector("#agent-response");
  const replies = [
    ["В плане три ролика. Сценарий готов. По съёмке остался вопрос о времени, обложка ждёт проверки.", "В декабрьском плане четыре задания. Ближайшая публикация запланирована на 11 декабря."],
    ["Просрочена задача «Согласовать время съёмки».", "В этом плане нет просроченных задач."],
    ["На проверке обложка первого ролика.", "На проверке текст анонса студенческой встречи."],
    ["Сценарий ведёт редактор, съёмку — оператор, обложку — дизайнер.", "В плане есть задачи редактора и фотографа. Больше деталей можно посмотреть в нагрузке команды."],
  ];
  chosen.addEventListener("change", () => { response.hidden = true; });
  command.addEventListener("input", () => command.setCustomValidity(""));
  main.querySelectorAll("[data-prompt]").forEach((shortcut) => shortcut.addEventListener("click", () => {
    command.value = agentPrompts[Number(shortcut.dataset.prompt)][2];
    command.setCustomValidity("");
    command.focus();
  }));
  main.querySelector("#agent-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const request = command.value.trim();
    if (!request) {
      command.setCustomValidity("Введите команду или вопрос.");
      command.reportValidity();
      return;
    }
    const index = agentPrompts.findIndex(([, , prompt]) => prompt === request);
    const message = replies[index]?.[Number(chosen.value)] ?? "Выберите один из быстрых запросов, чтобы увидеть пример ответа.";
    response.hidden = false;
    response.innerHTML = `<strong>Пример ответа</strong><p>${message}</p>`;
  });
}

if (screen === "calendar") {
  let date = new Date(Date.UTC(2026, 11, 7));
  let mode = "week";
  const panel = main.querySelector(".calendar-panel");
  const days = main.querySelector("#calendar-days");
  const period = main.querySelector("#calendar-period");
  const empty = main.querySelector("#calendar-empty");

  function renderCalendar() {
    period.textContent = calendarPeriod(date, mode);
    days.dataset.mode = mode;
    days.innerHTML = calendarDays(date, mode);
    empty.hidden = days.querySelector("[data-eventful=true]") !== null;
    panel.querySelectorAll("[data-calendar-mode]").forEach((choice) => {
      choice.setAttribute("aria-pressed", String(choice.dataset.calendarMode === mode));
    });
  }

  panel.addEventListener("click", (event) => {
    const control = event.target.closest("button");
    if (!control) return;
    if (control.dataset.calendarMode) {
      mode = control.dataset.calendarMode;
    } else {
      const increment = Number(control.dataset.period);
      date = mode === "week" ? addDays(date, increment * 7) : new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + increment, 7));
    }
    renderCalendar();
  });
  renderCalendar();
}
