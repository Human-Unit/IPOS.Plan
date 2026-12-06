import { expect, test } from "@playwright/test";

test("agent reads the plan and saves only confirmed proposals", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Импорт JSON", exact: true }).click();
  await page.getByLabel("JSON плана", { exact: true }).fill(JSON.stringify({
    schemaVersion: 1, title: "Редакция: проверка агента",
    blocks: [{ id: "brief", type: "task", props: { taskId: "film" } }],
    tasks: { film: { id: "film", title: "Интервью", status: "todo", priority: "medium", deadline: "2024-01-01" } },
  }));
  await page.getByRole("button", { name: "Проверить и посмотреть" }).click();
  await page.getByRole("button", { name: "Подтвердить импорт" }).click();
  await expect(page).toHaveURL(/\/plan\//);
  await page.goto("/");
  await page.getByRole("link", { name: "Агент", exact: true }).click();
  await expect(page).toHaveURL(/\/agent$/);
  const planChoice = page.getByRole("combobox", { name: "Контент-план", exact: true });
  await planChoice.selectOption({ label: "Редакция: проверка агента" });
  await page.getByRole("button", { name: "Что просрочено?" }).click();
  await expect(page.getByRole("link", { name: "Интервью" })).toHaveAttribute("href", /#task=film$/);

  async function command(text: string) {
    await page.getByLabel("Команда", {exact:true}).fill(text);
    await page.getByRole("button", { name: "Отправить команду" }).click();
  }
  await command("Перемести «Интервью» в Монтаж");
  await expect(page.getByRole("region", { name: "Предложенное изменение" })).toContainText("Монтаж");
  await page.getByRole("button", { name: "Отклонить" }).click();
  await page.getByRole("button", { name: "Что просрочено?" }).click();
  await expect(page.getByRole("region", { name: "Ответ агента" })).toContainText("К выполнению");

  await command("Перемести «Интервью» в Монтаж");
  await page.getByRole("button", { name: "Применить изменение" }).click();
  await expect(page.getByText("Изменение сохранено в плане.")).toBeVisible();
  await command("Создай задачу «Сценарий Reels»");
  await page.getByRole("button", { name: "Применить изменение" }).click();
  await expect(page.getByText("Изменение сохранено в плане.")).toBeVisible();
  await page.goto("/board");
  await expect(page.locator('[data-stage="editing"]').getByRole("link", { name: "Интервью" })).toBeVisible();
  await expect(page.locator('[data-stage="idea"]').getByRole("link", { name: "Сценарий Reels" })).toBeVisible();
});

test("agent page has no horizontal overflow on phones", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await page.goto("/");
  await page.getByRole("link", { name: "Агент", exact: true }).click();
  await expect(page).toHaveURL(/\/agent$/);
  await expect(page.getByRole("heading", { name: "Агент медиасектора" })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Контент-план", exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("AI interpretation is not available to anonymous or cross-origin requests", async ({ request }) => {
  const url = "/api/agent/interpret";
  const data = { instruction: "Покажи просроченные задачи" };
  expect((await request.post(url, { headers: { origin: "https://example.com" }, data })).status()).toBe(403);
  expect((await request.post(url, { headers: { origin: "http://127.0.0.1:3105" }, data })).status()).toBe(401);
});
