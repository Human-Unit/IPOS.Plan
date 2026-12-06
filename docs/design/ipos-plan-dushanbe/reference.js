const composer = document.querySelector("#composer");
const plan = document.querySelector("#plan");
const command = document.querySelector("#command");
const response = document.querySelector("#response");
const responsePlan = document.querySelector("#response-plan");
const responseText = document.querySelector("#response-text");
const themeButtons = document.querySelectorAll("[data-theme-choice]");
const preview = document.querySelector("#preview");
const previewTitle = document.querySelector("#preview-title");
const previewCopy = document.querySelector("#preview-copy");
const previewActions = document.querySelector("#preview-actions");

const shortcuts = {
  summary: {
    prompt: "Покажи сводку по текущему плану.",
    replies: [
      "Три ролика в плане. Сценарий готов, съёмка в работе, обложка ожидает проверки.",
      "Четыре публикации в плане. Две в работе, одна ожидает проверки, одна запланирована.",
    ],
  },
  overdue: {
    prompt: "Какие задачи просрочены?",
    replies: [
      "Просрочена одна задача — согласовать время съёмки.",
      "В этом плане нет просроченных задач.",
    ],
  },
  review: {
    prompt: "Какие материалы сейчас на проверке?",
    replies: [
      "На проверке обложка первого ролика.",
      "На проверке текст анонса студенческой встречи.",
    ],
  },
  workload: {
    prompt: "Покажи нагрузку команды по этому плану.",
    replies: [
      "Две задачи у редактора, по одной у оператора и дизайнера.",
      "Две задачи у редактора, одна у фотографа, одна у дизайнера.",
    ],
  },
};

const panels = {
  plans: { title: "Планы", copy: "Выберите план из примера, чтобы открыть его в агенте." },
  team: { title: "Команда", copy: "Роли в примере медиасектора — редактор, фотограф, оператор и дизайнер." },
};

themeButtons.forEach((button) => {
  button.addEventListener("click", () => {
    document.documentElement.dataset.theme = button.dataset.themeChoice;
    themeButtons.forEach((choice) => choice.setAttribute("aria-pressed", String(choice === button)));
  });
});

function fillPrompt(key) {
  command.value = shortcuts[key].prompt;
  command.setCustomValidity("");
  command.focus();
}

document.querySelectorAll("[data-shortcut]").forEach((button) => {
  button.addEventListener("click", () => fillPrompt(button.dataset.shortcut));
});

plan.addEventListener("change", () => { response.hidden = true; });
command.addEventListener("input", () => command.setCustomValidity(""));

composer.addEventListener("submit", (event) => {
  event.preventDefault();
  const request = command.value.trim();
  if (!request) {
    command.setCustomValidity("Введите команду или вопрос.");
    command.reportValidity();
    return;
  }

  const shortcut = Object.values(shortcuts).find(({ prompt }) => prompt === request);
  const message = shortcut
    ? shortcut.replies[plan.selectedIndex]
    : "В макете есть готовые ответы для четырёх быстрых запросов. Выберите один из них, чтобы увидеть пример.";
  response.hidden = false;
  responsePlan.textContent = plan.value;
  responseText.textContent = message;
});

document.querySelectorAll("[data-panel]").forEach((button) => {
  button.addEventListener("click", () => {
    const panel = button.dataset.panel;
    previewTitle.textContent = panels[panel].title;
    previewCopy.textContent = panels[panel].copy;
    previewActions.replaceChildren();

    if (panel === "plans") {
      Array.from(plan.options).forEach((option, index) => {
        const choice = document.createElement("button");
        choice.type = "button";
        choice.textContent = option.textContent;
        choice.addEventListener("click", () => {
          plan.selectedIndex = index;
          response.hidden = true;
          preview.close();
          plan.focus();
        });
        previewActions.append(choice);
      });
    } else {
      const workload = document.createElement("button");
      workload.type = "button";
      workload.textContent = "Спросить о нагрузке";
      workload.addEventListener("click", () => {
        preview.close();
        fillPrompt("workload");
      });
      previewActions.append(workload);
    }

    preview.showModal();
  });
});
