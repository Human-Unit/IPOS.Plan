import { expect, test } from "@playwright/test";

test("workspace keeps Agent confirmation, dashboard counts, and navigation connected", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Контент-план — День студента" })).toBeVisible();
  await page.getByRole("link", { name: "Агент", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Агент медиасектора" })).toBeVisible();
  await expect(page.locator(".ipos-agent-picker")).toContainText("Контент-план — День студента");
  await expect(page.getByRole("combobox", { name: "Активный план" })).toHaveCount(0);
  await page.getByRole("button", { name: "Сводка", exact: true }).click();
  await page.getByRole("button", { name: "Отправить", exact: true }).click();
  const answer = page.getByRole("region", { name: "Ответ агента" });
  await expect(answer).toContainText("Задач в плане: 3.");

  await page.getByRole("textbox", { name: "Команда или вопрос" }).fill("Создай задачу: Найти фото");
  await page.getByRole("button", { name: "Отправить", exact: true }).click();
  await page.getByRole("button", { name: "Отмена", exact: true }).click();
  await page.getByRole("button", { name: "Сводка", exact: true }).click();
  await page.getByRole("button", { name: "Отправить", exact: true }).click();
  await expect(answer).toContainText("Задач в плане: 3.");
  const thread = page.getByRole("list", { name: "Диалог с агентом" });
  await expect(thread.locator(":scope > li")).toHaveCount(3);
  await expect(thread).toContainText("Изменение отменено.");
  await page.getByRole("button", { name: "Новый чат" }).click();
  await expect(thread).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "С чего начнём?" })).toBeVisible();

  await page.getByRole("textbox", { name: "Команда или вопрос" }).fill("Создай задачу: Найти фото");
  await page.getByRole("button", { name: "Отправить", exact: true }).click();
  await page.getByRole("button", { name: "Подтвердить", exact: true }).click();
  await answer.getByRole("link", { name: "Открыть задачу" }).click();
  await expect(page).toHaveURL(/#task=/);
  await expect(page.getByRole("button", { name: "Свойства задачи: Найти фото" })).toBeVisible();

  await page.getByRole("link", { name: "Обзор", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Обзор медиасектора" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Не завершено/ })).toContainText("3");
  const library = page.getByRole("region", { name: "Сохранённые планы" });
  await expect(page.getByRole("link", { name: /Открыть последний изменённый план/ })).toBeVisible();
  await library.getByRole("searchbox", { name: "Поиск планов" }).fill("Найти фото");
  await expect(library.getByRole("link", { name: "Контент-план — День студента" })).toBeVisible();
  await library.getByRole("button", { name: "Просрочено", exact: true }).click();
  await expect(library.getByText("Планы не найдены.", { exact: false })).toBeVisible();
  await expect(page.getByRole("link", { name: /Открыть последний изменённый план/ })).toBeVisible();
  await page.getByRole("link", { name: /0 Просрочено/ }).click();
  await expect(page).toHaveURL(/analytics#analytics-overdue-title$/);
  await expect(page.getByRole("heading", { name: "Просроченные дедлайны" })).toBeFocused();
  await page.getByRole("link", { name: "Обзор", exact: true }).click();
  await page.getByRole("button", { name: "Тёмная тема" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.getByRole("link", { name: /1 На проверке/ }).click();
  await expect(page).toHaveURL(/board#stage-review$/);
  await expect(page.getByRole("heading", { name: "Доска производства" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Найти фото" })).toBeVisible();
  await expect(page.locator("html")).toHaveClass(/dark/);
});

test("Agent previews calendar events and assigns a real participant only after confirmation", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-06T12:00:00Z"));
  await page.goto("/activists");
  await page.getByRole("button", { name: "Добавить человека" }).click();
  await page.getByLabel("Имя и фамилия").fill("Алина Юсупова");
  await page.getByRole("button", { name: "Сохранить профиль" }).click();
  await expect(page.getByRole("heading", { name: "Алина Юсупова" })).toBeVisible();

  await page.goto("/");
  await expect(page.getByRole("link", { name: "Контент-план — День студента", exact: true })).toBeVisible();
  const fixture = {
    schemaVersion: 1,
    title: "Неделя интервью",
    tasks: {
      interview: { id: "interview", title: "Интервью", status: "todo", priority: "medium", deadline: "2026-12-07", assignee: "Редакция" },
      shoot1: { id: "shoot1", title: "Съёмка", status: "todo", priority: "medium" },
      shoot2: { id: "shoot2", title: "Съёмка", status: "todo", priority: "medium" },
    },
    blocks: ["interview", "shoot1", "shoot2"].map(taskId => ({ type: "task", props: { taskId } })),
  };
  await page.getByRole("button", { name: "Импорт JSON", exact: true }).click();
  await page.getByLabel("JSON плана", { exact: true }).fill(JSON.stringify(fixture));
  await page.getByRole("button", { name: "Проверить и посмотреть" }).click();
  await page.getByRole("button", { name: "Подтвердить импорт" }).click();
  await page.waitForURL(/\/plan\//);
  await page.getByRole("link", { name: "Агент", exact: true }).click();
  const prompt = page.getByRole("textbox", { name: "Команда или вопрос" });
  const answer = page.getByRole("region", { name: "Ответ агента" });
  const picker = page.getByRole("combobox", { name: "Активный план" });
  await page.setViewportSize({ width: 390, height: 850 });
  await picker.press("ArrowDown");
  const plans = page.getByRole("listbox");
  await expect(plans.getByRole("option", { name: "Контент-план — День студента" })).toBeVisible();
  await expect(plans.getByRole("option", { name: "Неделя интервью" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.keyboard.press("Escape");
  await expect(plans).toBeHidden();
  await expect(picker).toBeFocused();
  await picker.click();
  await plans.getByRole("option", { name: "Неделя интервью" }).click();
  await expect(picker).toContainText("Неделя интервью");
  await page.setViewportSize({ width: 1440, height: 900 });

  await page.getByRole("button", { name: "Календарь", exact: true }).click();
  await prompt.press("Enter");
  await expect(answer.getByRole("link", { name: "Интервью" })).toHaveAttribute("href", /#task=interview$/);
  await expect(answer.getByRole("link", { name: "Открыть календарь" })).toHaveAttribute("href", "/calendar");
  await picker.click();
  await plans.getByRole("option", { name: "Контент-план — День студента" }).click();
  await expect(answer).toHaveCount(0);
  await picker.click();
  await plans.getByRole("option", { name: "Неделя интервью" }).click();
  await expect(answer.getByRole("link", { name: "Интервью" })).toBeVisible();

  await prompt.fill("Назначь «Съёмка» Алина Юсупова");
  await prompt.press("Enter");
  await expect(answer.getByRole("alert")).toContainText("несколько задач");
  await expect(page.getByRole("button", { name: "Подтвердить", exact: true })).toHaveCount(0);

  await page.locator(".ipos-agent-more summary").click();
  await page.getByRole("button", { name: "Назначить участника на задачу" }).click();
  await expect(prompt).toHaveValue("Назначь «Интервью» «Алина Юсупова»");
  await prompt.press("Enter");
  await expect(page.getByRole("heading", { name: "Назначить участника?" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(prompt).toBeFocused();
  await page.getByRole("button", { name: "Нагрузка" }).click();
  await prompt.press("Enter");
  await expect(answer).toContainText("с привязкой к профилю: 0 из 3");

  await prompt.fill("Назначь «Интервью» Алина Юсупова");
  await prompt.press("Enter");
  await page.getByRole("button", { name: "Подтвердить", exact: true }).click();
  await expect(answer).toContainText("Участник назначен");
  await answer.getByRole("link", { name: "Открыть задачу" }).click();
  await expect(page).toHaveURL(/#task=interview$/);
  await page.reload();
  const brief = page.locator(".task-brief").filter({ has: page.getByRole("button", { name: "Свойства задачи: Интервью", exact: true }) });
  await expect(brief.getByRole("link", { name: "Алина Юсупова" })).toBeVisible();
  await expect(brief).toContainText("Редакция");
});
