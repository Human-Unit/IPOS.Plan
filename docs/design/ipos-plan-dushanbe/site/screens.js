const icon = (name) => `<svg class="icon" aria-hidden="true"><use href="#${name}"/></svg>`;
const url = (screen) => `?screen=${screen}`;
const action = (label, screen, glyph = "", primary = false) =>
  `<a class="button ${primary ? "primary" : ""}" href="${url(screen)}">${glyph ? icon(glyph) : ""}${label}</a>`;
const button = (label, command, glyph = "", primary = false) =>
  `<button type="button" class="button ${primary ? "primary" : ""}" data-command="${command}">${glyph ? icon(glyph) : ""}${label}</button>`;
const mark = (label, tone = "neutral") => `<span class="status" data-tone="${tone}"><i></i>${label}</span>`;
const heading = (title, copy, actions = "") => `
  <div class="page-heading"><div><h1>${title}</h1><p>${copy}</p></div>
  ${actions ? `<div class="actions">${actions}</div>` : ""}</div>`;
const crumb = (label, page) => `<a class="crumb" href="${url(page)}">${icon("back")}${label}</a>`;
const panelHeading = (title, detail = "") => `<div class="panel-heading"><h2>${title}</h2>${detail}</div>`;
const notice = (text, glyph = "info") => `<p class="notice">${icon(glyph)}<span>${text}</span></p>`;
const searchField = (label, placeholder) => `<label class="search-field">${icon("search")}<span class="visually-hidden">${label}</span><input type="search" data-filter="search" placeholder="${placeholder}"></label>`;
const filter = (label, options, key = "status") => `<label class="field filter"><span>${label}</span><select data-filter="${key}">${options.map(([value, text]) => `<option value="${value}">${text}</option>`).join("")}</select></label>`;
const noResults = `<p class="empty-result" data-empty hidden role="status">Ничего не найдено. Измените поиск или фильтры.</p>`;

const demoPlans = [
  { name: "ИПОС · План трёх Reels", detail: "Сценарий, съёмка и обложка", status: "В работе", tone: "active", updated: "5 дек", tasks: 3 },
  { name: "Декабрь · Контент-план", detail: "Анонсы, репортажи и публикации", status: "На проверке", tone: "review", updated: "4 дек", tasks: 4 },
  { name: "Знакомство со студсоветом", detail: "Серия материалов о команде", status: "Черновик", tone: "neutral", updated: "2 дек", tasks: 2 },
  { name: "Осенний дайджест", detail: "Итоги мероприятий за семестр", status: "Готово", tone: "success", updated: "28 ноя", tasks: 5 },
];
const demoPeople = [
  { name: "Мадина Каримова", initials: "МК", role: "Редактор", team: "Медиасектор", status: "Активист", tone: "active", open: 3, review: 2, late: 0 },
  { name: "Фарид Саидов", initials: "ФС", role: "Оператор", team: "Медиасектор", status: "Активист", tone: "active", open: 2, review: 0, late: 1 },
  { name: "Ситора Рахимова", initials: "СР", role: "Дизайнер", team: "Медиасектор", status: "Активист", tone: "active", open: 2, review: 1, late: 0 },
  { name: "Алишер Нуров", initials: "АН", role: "Фотограф", team: "Медиасектор", status: "Кандидат", tone: "neutral", open: 1, review: 0, late: 0 },
];
const demoTasks = [
  { name: "Подготовить сценарий", id: "script", status: "Готово", tone: "success", owner: "Мадина Каримова", short: "Мадина", date: "3 дек", plan: 0 },
  { name: "Согласовать время съёмки", id: "shoot", status: "Просрочено", tone: "overdue", owner: "Фарид Саидов", short: "Фарид", date: "4 дек", plan: 0 },
  { name: "Проверить обложку Reels", id: "cover", status: "На проверке", tone: "review", owner: "Ситора Рахимова", short: "Ситора", date: "7 дек", plan: 0 },
  { name: "Текст анонса студенческой встречи", id: "announcement", status: "На проверке", tone: "review", owner: "Мадина Каримова", short: "Мадина", date: "8 дек", plan: 1 },
  { name: "Фотографии для дайджеста", id: "digest", status: "В работе", tone: "active", owner: "Алишер Нуров", short: "Алишер", date: "10 дек", plan: 1 },
  { name: "Подготовить публикацию Reels", id: "release", status: "Запланировано", tone: "neutral", owner: "Мадина Каримова", short: "Мадина", date: "11 дек", plan: 1 },
];
const additionalBriefs = [
  { name: "Идеи для зимней серии", id: "winter", status: "Идея", tone: "neutral", owner: "Мадина Каримова", short: "Мадина", date: "12 дек", plan: 2 },
  { name: "Монтаж анонса встречи", id: "edit-meeting", status: "В работе", tone: "active", owner: "Ситора Рахимова", short: "Ситора", date: "9 дек", plan: 1 },
  { name: "Знакомство с медиасектором", id: "media-group", status: "Опубликовано", tone: "success", owner: "Мадина Каримова", short: "Мадина", date: "28 ноя", plan: 3 },
  { name: "Опубликовать дайджест", id: "digest-release", status: "Запланировано", tone: "neutral", owner: "Мадина Каримова", short: "Мадина", date: "12 дек", plan: 3 },
];
const allBriefs = [...demoTasks, ...additionalBriefs];
const statusOptions = [["", "Все статусы"], ["active", "В работе"], ["review", "На проверке"], ["success", "Готово"], ["overdue", "Просрочено"]];
const planOptions = [["", "Все планы"], ...demoPlans.map((plan, index) => [index, plan.name])];
const editorURL = (index = 0, task = "") => `?screen=editor&plan=${index}${task ? "&task=" + task : ""}`;
const personURL = (index = 0) => `?screen=person&person=${index}`;

function siteMap(groups) {
  return `<section class="page map-page">
    ${heading("Дизайн IPOS.Plan", "Страницы рабочего пространства студенческого совета филиала МГУ в Душанбе.", action("Открыть агент", "agent", "arrow", true))}
    <div class="map-groups">${groups.map((group) => `<section class="panel map-group">
      ${panelHeading(group.title)}<ul>${group.pages.map(([id, label, note]) => `<li><a href="${url(id)}">
        <span><strong>${label}</strong><small>${note}</small></span>${icon("arrow")}</a></li>`).join("")}</ul>
    </section>`).join("")}</div>
  </section>`;
}

const agentPrompts = [
  ["file", "Сводка", "Покажи сводку по текущему плану."],
  ["clock", "Просрочено", "Какие задачи просрочены?"],
  ["check", "На проверке", "Какие материалы сейчас на проверке?"],
  ["chart", "Нагрузка", "Покажи нагрузку команды по этому плану."],
];

function agentScreen() {
  return `<div class="screen agent-screen">
    <section class="workspace" aria-labelledby="welcome">
      <div class="workspace-content">
        <h1 id="welcome">Что в плане<br>на сегодня?</h1>
        <p class="intro">Спросите агента о задачах и сроках медиасектора или откройте сводку по плану.</p>
        <form class="composer" id="agent-form">
          <div class="plan-row"><label for="agent-plan">Текущий план</label><div class="plan-control">
            <span class="plan-icon">${icon("layers")}</span>
            <select id="agent-plan" name="plan">${demoPlans.slice(0, 2).map((plan, index) => `<option value="${index}">${plan.name}</option>`).join("")}</select>
            <span class="plan-chevron">${icon("chevron")}</span>
          </div></div>
          <div class="command-row"><label class="visually-hidden" for="agent-command">Команда или вопрос</label>
            <textarea id="agent-command" rows="2" maxlength="300" placeholder="Напишите команду или вопрос…" required></textarea>
            <button class="send-button" type="submit" aria-label="Отправить">${icon("send")}</button>
          </div>
        </form>
        <div class="shortcuts" role="group" aria-label="Быстрые запросы">
          ${agentPrompts.map(([glyph, label], index) => `<button type="button" data-prompt="${index}">${icon(glyph)}${label}</button>`).join("")}
        </div>
        <p class="confirmation">${icon("shield")}Изменения применяются после подтверждения.</p>
        <div class="response" id="agent-response" role="status" hidden></div>
      </div>
    </section>
    <figure class="campus">
      <img src="../campus-dushanbe.webp" alt="Иллюстрация фасада Душанбинского филиала МГУ в сумерках">
      <figcaption><div class="campus-title">Филиал МГУ<br>в Душанбе</div>
      <div class="campus-meta"><span>${icon("pin")}ул. Бохтар, 35/1</span><span>Иллюстрация</span></div></figcaption>
    </figure>
  </div>`;
}

function planRows(admin) {
  return demoPlans.map((plan, index) => {
    const terms = allBriefs.filter((task) => task.plan === index).map((task) => `${task.name} ${task.owner}`);
    return `<li class="list-row plan-row-item" data-item data-status="${plan.tone}" data-search="${terms.join(" ")}">
    <div class="item-main"><span class="item-icon">${icon("file")}</span><div>
      <a href="${editorURL(index)}"><strong>${plan.name}</strong></a><small>${plan.detail}</small>
    </div></div>
    <span class="row-detail muted">${plan.tasks} ${plan.tasks === 5 ? "задач" : "задачи"}</span>
    ${admin ? '<span class="row-detail muted">В этом браузере</span>' : mark(plan.status, plan.tone)}
    <time class="row-detail muted">${plan.updated}</time>
    <a class="icon-link" href="${editorURL(index)}" aria-label="Открыть ${plan.name}">${icon("arrow")}</a>
  </li>`;
  }).join("");
}

function plansScreen(admin = false) {
  const title = admin ? "Мои планы" : "Контент-планы";
  const copy = admin ? "Черновики и редактор рабочего пространства администратора." : "Библиотека планов, брифов и задач медиасектора.";
  const actions = (admin ? action("Выйти", "login", "exit") : button("Импорт JSON", "import")) + button("Новый план", "new-plan", "plus", true);
  return `<section class="page ${admin ? "admin-page" : ""}">
    ${admin ? crumb("К контент-планам", "plans") : ""}${heading(title, copy, actions)}
    ${admin ? notice("Черновики сохраняются в этом браузере. Опубликованные планы доступны по отдельной ссылке.", "lock") : ""}
    <div class="content-layout">
      <section class="panel list-panel" aria-label="Сохранённые планы">
        ${panelHeading("Сохранённые планы", '<span class="count" data-count>4</span>')}
        <div class="toolbar">${searchField("Поиск планов", "План, задача или ответственный…")}
        ${admin ? "" : filter("Статус", [["", "Все планы"], ...statusOptions.slice(1, 4), ["neutral", "Черновик"]])}</div>
        <ul class="data-list">${planRows(admin)}</ul>${noResults}
      </section>
      <aside class="rail">
        ${admin ? `<section class="panel rail-panel"><h2>Публичный просмотр</h2>
          <p>Получатели ссылки открывают опубликованный план без входа в админку.</p>
          ${action("Пример публикации", "published", "globe")}</section>` : `
          <section class="panel rail-panel deadline"><h2>Ближайший срок</h2>
            <time datetime="2026-12-07"><strong>07</strong><span>декабря<br>понедельник</span></time>
            <a class="text-link" href="${editorURL(0, "cover")}">Проверить обложку Reels ${icon("arrow")}</a>
          </section>
          <section class="panel rail-panel"><h2>Задачи в библиотеке</h2>
            <dl class="key-values"><div><dt>Всего</dt><dd>14</dd></div><div><dt>На проверке</dt><dd>3</dd></div><div><dt>Просрочено</dt><dd>1</dd></div></dl>
            ${action("Нагрузка команды", "workload", "chart")}</section>`}
      </aside>
    </div>
  </section>`;
}

function loginScreen() {
  return `<div class="page login-page"><section class="login-layout">
    <div class="login-content">${crumb("К контент-планам", "plans")}
      <div class="login-inner"><span class="item-icon">${icon("lock")}</span>
        <h1>Вход в админку</h1><p>Доступ к рабочему пространству администратора.</p>
        <form id="login-form">
          <label class="field">Пароль администратора<input type="password" id="preview-password" autocomplete="off" disabled placeholder="Пароль"></label>
          <p class="muted">В макете доступен демонстрационный вход.</p>
          ${action("Открыть демо админки", "admin", "arrow", true)}
        </form>
      </div></div>
    <figure class="campus login-campus">
      <img src="../campus-dushanbe.webp" alt="Иллюстрация филиала МГУ в Душанбе">
      <figcaption><div class="campus-title">Филиал МГУ<br>в Душанбе</div><div class="campus-meta"><span>${icon("pin")}ул. Бохтар, 35/1</span><span>Иллюстрация</span></div></figcaption>
    </figure>
  </section></div>`;
}

function personAvatar(person) {
  return `<span class="avatar" aria-hidden="true">${person.initials}</span>`;
}

function teamScreen() {
  return `<section class="page">
    ${heading("Активисты", "Справочник участников студенческого совета и их заданий.", action("Нагрузка команды", "workload", "chart") + button("Добавить человека", "add-person", "plus", true))}
    <section class="panel list-panel" aria-label="Участники">
      ${panelHeading("Участники", '<span class="count" data-count>4</span>')}
      <div class="toolbar">${searchField("Поиск участников", "Имя или другое написание…")}
      ${filter("Статус", [["", "Все участники"], ["active", "Активисты"], ["neutral", "Кандидаты"]])}</div>
      <ul class="data-list">
        ${demoPeople.map((person, index) => `<li class="list-row people-row" data-item data-status="${person.tone}">
          <div class="item-main">${personAvatar(person)}<div><a href="${personURL(index)}"><strong>${person.name}</strong></a><small>${person.role}</small></div></div>
          <span class="row-detail muted">${person.team}</span>${mark(person.status, person.tone)}
          <span class="row-detail muted">${person.open} в работе</span>
          <a class="icon-link" href="${personURL(index)}" aria-label="Профиль: ${person.name}">${icon("arrow")}</a>
        </li>`).join("")}
      </ul>${noResults}
    </section>
  </section>`;
}

function taskRows(tasks) {
  return `<ul class="data-list task-list">${tasks.map((task) => `<li class="list-row task-row" data-item data-status="${task.tone}" data-person="${demoPeople.findIndex((person) => person.name === task.owner)}" data-plan="${task.plan}">
    <div class="item-main"><span class="item-icon">${icon("file")}</span><div><a href="${editorURL(task.plan, task.id)}"><strong>${task.name}</strong></a><small>${demoPlans[task.plan].name}</small></div></div>
    <span class="row-detail muted">${task.short}</span>${mark(task.status, task.tone)}<time class="row-detail muted">${task.date}</time>
  </li>`).join("")}</ul>`;
}

function personScreen(index) {
  const person = demoPeople[index];
  const tasks = demoTasks.filter((task) => task.owner === person.name);
  return `<section class="page">${crumb("Активисты", "team")}
    <div class="profile-heading">${personAvatar(person)}${heading(person.name, `${person.role} · ${person.team}`, button("Редактировать профиль", "edit-person"))}</div>
    <div class="content-layout">
      <section class="panel list-panel" aria-label="Задания профиля">
        ${panelHeading("Задания", '<span class="count" data-count>' + tasks.length + '</span>')}
        <div class="toolbar">${filter("Статус", statusOptions)}</div>${taskRows(tasks)}${noResults}
      </section>
      <aside class="rail"><section class="panel rail-panel"><h2>Профиль</h2>
        <dl class="key-values"><div><dt>Статус</dt><dd>${mark(person.status, person.tone)}</dd></div><div><dt>Роль</dt><dd>${person.role}</dd></div><div><dt>Команда</dt><dd>${person.team}</dd></div></dl>
      </section><section class="panel rail-panel"><h2>Локальные заметки</h2><p>В демопрофиле нет заметок.</p></section></aside>
    </div>
  </section>`;
}

function workloadScreen() {
  return `<section class="page">${crumb("Активисты", "team")}
    ${heading("Нагрузка команды", "Назначенные задачи, сроки и распределение работы по участникам.")}
    <div class="content-layout">
      <section class="panel list-panel">
        ${panelHeading("Назначенные задания", '<span class="count" data-count>6</span>')}
        <div class="toolbar wrap">
          ${filter("Участник", [["", "Вся команда"], ...demoPeople.map((person, index) => [index, person.name])], "person")}
          ${filter("Статус", statusOptions)}${filter("План", planOptions, "plan")}
        </div>
        ${taskRows(demoTasks)}${noResults}
      </section>
      <aside class="rail"><section class="panel rail-panel"><h2>По участникам</h2><ul class="workload-summary">
        ${demoPeople.map((person, index) => `<li><a href="${personURL(index)}">${personAvatar(person)}${person.name}<strong>${person.open}</strong></a><progress value="${person.open}" max="4" aria-label="Задачи в работе: ${person.name}"></progress></li>`).join("")}
      </ul></section></aside>
    </div>
  </section>`;
}

function documentBody(plan, tasks, editable = false, selected = "") {
  const title = editable
    ? `<h2 contenteditable="plaintext-only" role="textbox" aria-label="Название плана" spellcheck="false">${plan.name}</h2>`
    : `<h1>${plan.name}</h1>`;
  const sectionLevel = editable ? "h3" : "h2";
  return `<article class="document-paper">
    <header class="paper-head">
      <img src="../student-council-emblem.svg" alt="" width="28" height="35">
      <p>Студенческий совет филиала МГУ в Душанбе<br><span>Медиасектор</span></p>
    </header>
    ${title}
    <p class="document-description">${plan.detail}</p>
    <section class="document-section">
      <${sectionLevel}>Цель</${sectionLevel}><p>Подготовить материалы для публикаций студенческого совета и распределить работу по команде.</p>
    </section>
    <section class="document-section">
      <${sectionLevel}>Задачи</${sectionLevel}>${tasks.length ? `<ol class="document-tasks">${tasks.map((task) => `<li ${selected === task.id ? 'data-current="true"' : ""}>
        <div><strong>${editable ? `<a href="${editorURL(task.plan, task.id)}">${task.name}</a>` : task.name}</strong>
        <small>${task.owner} · ${task.date}</small></div>${mark(task.status, task.tone)}
      </li>`).join("")}</ol>` : "<p>В этом демоплане пока нет заданий.</p>"}
    </section>
    <section class="document-section"><${sectionLevel}>Материалы</${sectionLevel}><p>Сценарий, исходники и файлы для публикации собираются в брифе задачи.</p></section>
  </article>`;
}

function editorScreen(index, requestedTask, reviewMode) {
  const plan = demoPlans[index];
  const tasks = allBriefs.filter((task) => task.plan === index);
  const task = tasks.find(({ id }) => id === requestedTask) || tasks.at(-1);
  const reviewBadge = task?.tone === "review" ? mark("На проверке", "review") : mark("Нет решения");
  const inspector = task ? `<aside class="panel editor-inspector" aria-label="Свойства выбранной задачи">
    <h2>Свойства задачи</h2><p class="inspector-title">${task.name}</p>
    ${filter("Статус", [["", task.status], ...statusOptions.slice(1, 4)], "editor-status")}
    ${filter("Ответственный", [["", task.owner], ...demoPeople.filter((person) => person.name !== task.owner).map((person) => [person.initials, person.name])], "owner")}
    <label class="field">Дедлайн<input type="date" value="2026-${task.date.endsWith("ноя") ? "11" : "12"}-${task.date.split(" ")[0].padStart(2, "0")}"></label>
    <details class="review-panel" ${reviewMode ? "open" : ""}>
      <summary>Редакционное согласование</summary>
      <div class="review-content">${reviewBadge}
        ${reviewMode ? '<p class="muted">Обложка загружена. Проверьте читаемость заголовка перед публикацией.</p>' : '<p class="muted">Откройте бриф, чтобы согласовать материал.</p>'}
        <label class="field">Комментарий<textarea rows="2" placeholder="Что нужно доработать?"></textarea></label>
        ${button("Согласовать", "approve", "check", true)}
        ${button("Вернуть на доработку", "revision")}
      </div>
    </details>
    <p id="editor-feedback" role="status" hidden></p>
  </aside>` : `<aside class="panel editor-inspector"><h2>Свойства задачи</h2><p class="muted">Выберите задачу в документе или откройте образец брифа.</p>${action("Открыть образец", "editor")}</aside>`;
  return `<section class="page editor-page">
    ${crumb("Контент-планы", "plans")}
    ${heading("Редактор плана", "Документ, задачи и свойства выбранного брифа.", action("Предпросмотр", "snapshot&plan=" + index, "file") + button("Поделиться", "share", "link") + button("Опубликовать", "publish", "globe", true))}
    <div class="editor-grid">
      <nav class="panel editor-outline" aria-label="Структура плана">
        <h2>Структура</h2><a href="#document">Документ</a>
        ${tasks.map((item) => `<a href="${editorURL(index, item.id)}" ${item === task ? 'aria-current="true"' : ""}>${icon("file")}${item.name}</a>`).join("")}
        ${button("Добавить задачу", "add-task", "plus")}
        <p class="save-status">${icon("check")}Демоверсия</p>
      </nav>
      <div class="document-stage" id="document">${documentBody(plan, tasks, true, task?.id)}</div>
      ${inspector}
    </div>
  </section>`;
}

function viewerScreen(published, index) {
  const stage = published ? "Опубликованный план" : "Общий снимок плана";
  return `<div class="page reader-page">
    <div class="reader-strip"><p>${icon(published ? "globe" : "link")}<strong>${stage}</strong><span>Только просмотр</span></p>
      ${button("Печать", "print", "file")}</div>
    ${documentBody(demoPlans[index], allBriefs.filter((task) => task.plan === index))}
    <p class="reader-note">${published ? "Опубликовано 5 декабря 2026" : "Снимок от 5 декабря 2026"} · IPOS.Plan</p>
  </div>`;
}

const boardStages = [
  { label: "Идея", tone: "neutral", cards: [additionalBriefs[0]] },
  { label: "Назначено", tone: "neutral", cards: [demoTasks[5]] },
  { label: "Производство", tone: "active", cards: [demoTasks[1], demoTasks[4]] },
  { label: "Монтаж", tone: "active", cards: [additionalBriefs[1]] },
  { label: "На проверке", tone: "review", cards: [demoTasks[2], demoTasks[3]] },
  { label: "Опубликовано", tone: "success", cards: [additionalBriefs[2]] },
];

function boardScreen() {
  return `<section class="page board-page">
    ${heading("Доска производства", "От идеи до публикации. Откройте карточку, чтобы увидеть задачу и её бриф.", action("Сроки в календаре", "calendar", "calendar"))}
    <div class="board-filters toolbar">
      ${filter("План", planOptions, "plan")}
      ${filter("Участник", [["", "Вся команда"], ...demoPeople.map((person, index) => [index, person.name])], "person")}
    </div>
    <div class="board-grid">${boardStages.map((stage) => `<section class="board-column panel">
      <div class="stage-heading" data-tone="${stage.tone}"><h2>${stage.label}</h2><span class="count" data-stage-count>${stage.cards.length}</span></div>
      <ul>${stage.cards.map((task) => `<li data-item data-plan="${task.plan}" data-person="${demoPeople.findIndex((person) => person.name === task.owner)}">
        <a href="${editorURL(task.plan, task.id)}"><strong>${task.name}</strong><small>${demoPlans[task.plan].name}</small>
          <span class="card-meta"><span>${task.short}</span><time>${task.date}</time></span>
        </a></li>`).join("")}</ul>
      <p class="stage-empty" data-stage-empty hidden>Нет задач</p>
    </section>`).join("")}</div>
  </section>`;
}

const calendarEvents = {
  "2026-12-04": [["shoot", "Дедлайн"]],
  "2026-12-07": [["cover", "Дедлайн"]],
  "2026-12-08": [["announcement", "Дедлайн"]],
  "2026-12-10": [["digest", "Дедлайн"]],
  "2026-12-11": [["release", "Публикация"]],
  "2026-12-12": [["digest-release", "Публикация"]],
};
const dayFormatter = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", timeZone: "UTC" });
const dateFormatter = new Intl.DateTimeFormat("ru-RU", { month: "long", year: "numeric", timeZone: "UTC" });
const weekdayFormatter = new Intl.DateTimeFormat("ru-RU", { weekday: "short", timeZone: "UTC" });
const addDays = (date, amount) => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + amount));
const monday = (date) => addDays(date, -(date.getUTCDay() + 6) % 7);

function calendarPeriod(date, mode) {
  if (mode === "month") return dateFormatter.format(date);
  return `${dayFormatter.format(monday(date))} – ${dayFormatter.format(addDays(monday(date), 6))}`;
}

function calendarDays(date, mode) {
  const first = mode === "week" ? monday(date) : monday(new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1)));
  const days = Array.from({ length: mode === "week" ? 7 : 42 }, (_, index) => addDays(first, index));
  return days.map((day) => {
    const key = day.toISOString().slice(0, 10);
    const events = calendarEvents[key] || [];
    return `<section class="calendar-day" data-eventful="${Boolean(events.length)}" data-outside="${day.getUTCMonth() !== date.getUTCMonth()}" aria-label="${dayFormatter.format(day)}">
      <h3><time datetime="${key}"><span>${weekdayFormatter.format(day)}</span> ${day.getUTCDate()}</time></h3>
      ${events.map(([taskId, event]) => {
        const task = allBriefs.find(({ id }) => id === taskId);
        return `<a class="calendar-event" data-tone="${event === "Публикация" ? "success" : "active"}" href="${editorURL(task.plan, task.id)}"><span>${event}</span><strong>${task.name}</strong></a>`;
      }).join("")}
    </section>`;
  }).join("");
}

function calendarScreen() {
  return `<section class="page">
    ${heading("Календарь", "Дедлайны задач и плановые публикации медиасектора.", action("Доска производства", "board", "board"))}
    <section class="panel calendar-panel">
      <div class="calendar-header">
        <div class="period-controls">
          <button class="button icon-button" type="button" data-period="-1" aria-label="Предыдущий период">${icon("back")}</button>
          <h2 id="calendar-period" aria-live="polite"></h2>
          <button class="button icon-button" type="button" data-period="1" aria-label="Следующий период">${icon("arrow")}</button>
        </div>
        <div class="segmented" aria-label="Вид календаря" role="group"><button type="button" data-calendar-mode="week" aria-pressed="true">Неделя</button><button type="button" data-calendar-mode="month" aria-pressed="false">Месяц</button></div>
      </div>
      <div class="calendar-grid" id="calendar-days"></div>
      <p class="calendar-empty" id="calendar-empty" hidden>В этом периоде нет событий в примере.</p>
    </section>
  </section>`;
}

function analyticsScreen() {
  const metrics = [
    ["Задач в планах", 14], ["На проверке", 3], ["Просрочено", 1], ["Публикаций на 7 дней", 2],
  ];
  return `<section class="page">
    ${heading("Аналитика редакции", "Сводка по задачам, просроченным срокам и ближайшим публикациям.", action("Нагрузка команды", "workload", "chart"))}
    <dl class="metric-strip">${metrics.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("")}</dl>
    <div class="analytics-grid">
      <section class="panel rail-panel chart-panel"><h2>Этапы производства</h2>
        <ul class="bar-list">${boardStages.map((stage, index) => {
          const value = [2, 2, 4, 1, 3, 2][index];
          return `<li><span>${stage.label}</span><progress max="4" value="${value}" aria-label="${stage.label}: ${value}"></progress><strong>${value}</strong></li>`;
        }).join("")}</ul>
      </section>
      <section class="panel rail-panel chart-panel"><h2>Ближайшие публикации</h2>
        <ul class="upcoming"><li><time datetime="2026-12-11">11 дек</time><a href="${editorURL(1, "release")}">Подготовить публикацию Reels</a></li>
        <li><time datetime="2026-12-12">12 дек</time><a href="${editorURL(3, "digest-release")}">Опубликовать дайджест</a></li></ul>
        <h2>Просроченный дедлайн</h2>
        <ul class="upcoming"><li><time datetime="2026-12-04">4 дек</time><a href="${editorURL(0, "shoot")}">Согласовать время съёмки</a></li></ul>
      </section>
    </div>
    <div class="analytics-grid analytics-secondary">
      <section class="panel rail-panel chart-panel"><h2>Активность за 7 дней</h2>
        <ul class="bar-list">${["30 ноя", "1 дек", "2 дек", "3 дек", "4 дек", "5 дек", "6 дек"].map((day, index) => {
          const value = [1, 0, 2, 1, 3, 2, 0][index];
          return `<li><span>${day}</span><progress max="3" value="${value}" aria-label="${day}: ${value} событий"></progress><strong>${value}</strong></li>`;
        }).join("")}</ul>
      </section>
      <section class="panel rail-panel chart-panel"><h2>Нагрузка участников</h2>
        <dl class="key-values">${demoPeople.map((person, index) => `<div><dt><a href="${personURL(index)}">${person.name}</a></dt><dd>${person.open} в работе</dd></div>`).join("")}</dl>
      </section>
    </div>
  </section>`;
}

function recoveryScreen() {
  return `<section class="page recovery-page"><div class="panel recovery-box">
    <span class="item-icon">${icon("info")}</span>
    <h1>Не удалось открыть приложение</h1>
    <p>Проверьте, разрешено ли хранение данных в браузере, и повторите попытку.</p>
    <div class="actions">${action("Повторить", "plans", "", true)}${action("К списку экранов", "map")}</div>
  </div></section>`;
}
