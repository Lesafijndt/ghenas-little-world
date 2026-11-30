import { test, expect } from "@playwright/test";
test("Russian title, exact subtitle, menus, journal and validation errors", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page).toHaveTitle("Маленький мир Гены");
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");
  await expect(
    page.getByText("Маленький мир для птицы с большим характером.", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Маленький мир Гены", exact: true }),
  ).toBeVisible();
  expect(await page.locator("body").innerText()).not.toMatch(
    /Start exploring|Settings|Little Wings|How to play/,
  );
  await page.getByRole("button", { name: "Начать прогулку" }).click();
  for (const panel of [
    "Настройки сада",
    "Твоя маленькая компания",
    "Локальные образцы",
    "Как играть",
    "Дневник открытий",
  ]) {
    await page.getByRole("button", { name: "Пауза", exact: true }).click();
    await page.getByRole("button", { name: panel, exact: true }).click();
    const text = await page.getByRole("dialog").innerText();
    expect(text).not.toMatch(
      /Garden settings|Local inspirations|Discovery journal|Make yourself|Choose images|Your little flock|No saved|Unexpected token/,
    );
    if (panel === "Дневник открытий")
      await expect(page.locator(".journal-list article")).toHaveCount(12);
    await page
      .getByRole("button", { name: "Закрыть окно", exact: true })
      .click();
  }
  await page.getByRole("button", { name: "Пауза", exact: true }).click();
  await page
    .locator(".save-tools input[type=file]")
    .setInputFiles({
      name: "сломано.json",
      mimeType: "application/json",
      buffer: Buffer.from("привет"),
    });
  await expect(page.locator(".toast")).toContainText("Не удалось");
  expect(await page.locator(".toast").innerText()).not.toMatch(
    /Unexpected|JSON|SyntaxError/,
  );
});
