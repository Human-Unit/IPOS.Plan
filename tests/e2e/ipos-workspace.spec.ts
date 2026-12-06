import { expect, test } from "@playwright/test";

test("workspace keeps Agent confirmation, dashboard counts, and navigation connected", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Контент-план — День студента" })).toBeVisible();
  await page.getByRole("link", { name: "Агент", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Что в плане на сегодня?" })).toBeVisible();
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
