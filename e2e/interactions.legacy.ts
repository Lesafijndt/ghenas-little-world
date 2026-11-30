import { test, expect, Page } from "@playwright/test";
const state = (p: Page) =>
  p.evaluate(() => (window as any).__LITTLE_WINGS__.snapshot());
async function start(p: Page) {
  await p.goto("/");
  await p.getByRole("button", { name: "Начать прогулку" }).click();
  await expect
    .poll(async () => (await state(p)).actors.length)
    .toBeGreaterThan(6);
}
async function nearIrina(p: Page) {
  await p.evaluate(() => {
    const api = (window as any).__LITTLE_WINGS__,
      h = api.snapshot().actors.find((a: any) => a.name === "Irina");
    api.teleport(
      h.x + Math.sin(h.yaw) * 0.7,
      h.y + 0.0752,
      h.z + Math.cos(h.yaw) * 0.7,
    );
  });
  await expect.poll(async () => (await state(p)).sim.flying).toBe(false);
  await p.keyboard.press("e");
  await expect(
    p.getByRole("button", { name: "Почесать хохолок" }),
  ).toBeVisible();
}
test("nearby names and all Irina choices appear, interaction returns and saves safe origin", async ({
  page,
}) => {
  await start(page);
  await expect(
    page.locator(".name-tag").filter({ hasText: /^Гена$/ }),
  ).toBeVisible();
  await nearIrina(page);
  await expect(
    page.getByRole("button", { name: "Поцелуй", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Посидеть на руке", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Почесать хохолок" }).click();
  await expect
    .poll(async () => (await state(page)).sim.action)
    .toBe("scritches");
  const held = await state(page);
  expect(held.sim.perched).toBe(true);
  expect(held.sim.y).toBeGreaterThan(held.visit.human.y + 1);
  await expect(
    page.locator(".name-tag").filter({ hasText: /^Ирина$/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Пауза", exact: true }).click();
  await page
    .getByRole("button", { name: "Сохранить день", exact: true })
    .click();
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("little-wings-save-v1")!),
  );
  expect(saved.sim.x).toBeCloseTo(held.visit.origin.x);
  expect(saved.sim.y).toBeCloseTo(held.visit.origin.y);
  await page.getByRole("button", { name: "Продолжить прогулку" }).click();
  await expect
    .poll(async () => (await state(page)).visit, { timeout: 10000 })
    .toBeNull();
  const done = await state(page);
  expect(done.sim.x).toBeCloseTo(held.visit.origin.x, 1);
  expect(done.sim.y).toBeCloseTo(held.visit.origin.y, 1);
});
test("kiss can pause in photo mode and cancel by Escape, hand perch cancels by movement", async ({
  page,
}) => {
  await start(page);
  await nearIrina(page);
  await page.getByRole("button", { name: "Поцелуй", exact: true }).click();
  await expect
    .poll(async () => (await state(page)).visit?.elapsed)
    .toBeGreaterThan(2.7);
  await page.getByRole("button", { name: "Включить фоторежим" }).click();
  const paused = (await state(page)).visit.elapsed;
  await page.waitForTimeout(300);
  expect((await state(page)).visit.elapsed).toBe(paused);
  for (const label of await page.locator(".name-tag").all())
    await expect(label).toBeHidden();
  await page.getByRole("button", { name: "Выйти из фоторежима" }).click();
  await page.keyboard.press("Escape");
  expect((await state(page)).visit).toBeNull();
  expect((await state(page)).sim.perched).toBe(false);
  await page.keyboard.down("q");
  await expect.poll(async () => (await state(page)).sim.flying).toBe(false);
  await page.keyboard.up("q");
  await nearIrina(page);
  await page
    .getByRole("button", { name: "Посидеть на руке", exact: true })
    .click();
  await expect.poll(async () => (await state(page)).sim.action).toBe("hand");
  await page.keyboard.press("w");
  expect((await state(page)).visit).toBeNull();
  expect((await state(page)).sim.perched).toBe(false);
});
test("real bundled calls decode; mute/zero animal volume/pause stop the animal channel", async ({
  page,
}) => {
  const external: string[] = [];
  page.on("request", (r) => {
    if (r.url().startsWith("https://")) external.push(r.url());
  });
  await start(page);
  await expect.poll(async () => (await state(page)).audio.ready).toBe(true);
  await page.keyboard.press("c");
  await expect
    .poll(async () => (await state(page)).audio.played)
    .toBeGreaterThan(0);
  await page.getByRole("button", { name: "Пауза", exact: true }).click();
  expect((await state(page)).audio.active).toBe(0);
  expect((await state(page)).audio.paused).toBe(true);
  await page.getByRole("button", { name: "Настройки сада" }).click();
  const slider = page.getByRole("slider", {
    name: "Животные: громкость",
    exact: true,
  });
  await slider.focus();
  await page.keyboard.press("Home");
  await page.getByRole("button", { name: "Закрыть окно" }).click();
  const count = (await state(page)).audio.played;
  await page.keyboard.press("c");
  expect((await state(page)).audio.played).toBe(count);
  expect((await state(page)).audio.active).toBe(0);
  await page.getByRole("button", { name: "Пауза", exact: true }).click();
  await page.getByRole("button", { name: "Настройки сада" }).click();
  await page
    .getByRole("slider", { name: "Животные: громкость", exact: true })
    .focus();
  await page.keyboard.press("End");
  await page.getByLabel("Выключить все звуки").check();
  await page.getByRole("button", { name: "Закрыть окно" }).click();
  const mutedCount = (await state(page)).audio.played;
  await page.keyboard.press("c");
  expect((await state(page)).audio.muted).toBe(true);
  expect((await state(page)).audio.played).toBe(mutedCount);
  expect((await state(page)).audio.active).toBe(0);
  expect(external).toEqual([]);
});
test("named cast is legible near animals and mobile has usable affection buttons", async ({
  page,
}) => {
  await start(page);
  await page.evaluate(() => {
    const api = (window as any).__LITTLE_WINGS__,
      cat = api.snapshot().actors.find((a: any) => a.name === "Huigi");
    api.teleport(13, cat.y + 0.0752, 1.8);
  });
  for (const name of ["Huigi", "Ksiusha", "Niunea", "Silvestru", "Kesha"])
    await expect(
      page
        .locator(".name-tag")
        .filter({ hasText: new RegExp("^" + name + "$") }),
    ).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await nearIrina(page);
  await page.getByRole("button", { name: "Почесать хохолок" }).click();
  await expect
    .poll(async () => (await state(page)).visit?.kind)
    .toBe("scratch");
  await page.getByRole("button", { name: "Закончить" }).click();
  expect((await state(page)).visit).toBeNull();
});
