import { test, expect, Page } from "@playwright/test";
const snapshot = (p: Page) =>
  p.evaluate(() => (window as any).__LITTLE_WINGS__.snapshot());
async function start(p: Page) {
  await p.goto("/");
  await expect(
    p.getByRole("button", { name: "Начать прогулку" }),
  ).toBeVisible();
  await p.getByRole("button", { name: "Начать прогулку" }).click();
  await expect(p.locator("canvas")).toBeVisible();
}
test("startup, real keyboard movement, flight, landing, camera and photo export", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await start(page);
  const a = await snapshot(page);
  await page.keyboard.down("w");
  await page.waitForTimeout(900);
  await page.keyboard.up("w");
  const b = await snapshot(page);
  expect(Math.hypot(a.sim.x - b.sim.x, a.sim.z - b.sim.z)).toBeGreaterThan(0.3);
  await page.keyboard.down(" ");
  await expect
    .poll(async () => (await snapshot(page)).sim.y, { timeout: 10000 })
    .toBeGreaterThan(1.5);
  await page.keyboard.up(" ");
  expect((await snapshot(page)).sim.flying).toBe(true);
  await page.keyboard.down("q");
  await expect
    .poll(async () => (await snapshot(page)).sim.flying, { timeout: 12000 })
    .toBe(false);
  await page.keyboard.up("q");
  await page.mouse.move(800, 400);
  await page.mouse.down();
  await page.mouse.move(1000, 450, { steps: 8 });
  await page.mouse.up();
  await page.keyboard.press("v");
  await page.getByRole("button", { name: "Включить фоторежим" }).click();
  const still = await snapshot(page);
  await page.keyboard.down("w");
  await page.waitForTimeout(300);
  await page.keyboard.up("w");
  expect((await snapshot(page)).sim.x).toBe(still.sim.x);
  const downloaded = page.waitForEvent("download");
  await page.getByRole("button", { name: "Сохранить снимок" }).click();
  const file = await downloaded;
  expect(file.suggestedFilename()).toMatch(/\.png$/);
  await file.saveAs("artifacts/photo-mode.png");
  await page.getByRole("button", { name: "Выйти из фоторежима" }).click();
  await page.screenshot({ path: "artifacts/game-desktop.png" });
  expect(errors).toEqual([]);
});
test("context interactions, authored discoveries, weather and events", async ({
  page,
}) => {
  await start(page);
  await page.evaluate(() => {
    const a = (window as any).__LITTLE_WINGS__;
    a.teleport(-5, 0.45, 1);
    a.trigger("discover");
  });
  await page.keyboard.press("e");
  await expect(page.getByRole("status")).toContainText(
    /семеч|завтрак|подсолнеч/i,
  );
  expect((await snapshot(page)).sim.discovered).toContain("seeds");
  await page.evaluate(() => (window as any).__LITTLE_WINGS__.trigger("rain"));
  expect((await snapshot(page)).weather).toBe("Rain");
  await page.getByRole("button", { name: "Открыть дневник открытий" }).click();
  await expect(
    page.getByText("Столик с завтраком", { exact: true }),
  ).toBeVisible();
});
test("manual save/load restores position after movement", async ({ page }) => {
  await start(page);
  await page.evaluate(() =>
    (window as any).__LITTLE_WINGS__.teleport(3, 0.45, 5),
  );
  await page.getByRole("button", { name: "Пауза" }).click();
  await page
    .getByRole("button", { name: "Сохранить день", exact: true })
    .click();
  const saved = await snapshot(page);
  await page.getByRole("button", { name: "Продолжить прогулку" }).click();
  await page.keyboard.down("d");
  await page.waitForTimeout(800);
  await page.keyboard.up("d");
  await page.getByRole("button", { name: "Пауза" }).click();
  await page
    .getByRole("button", { name: "Загрузить день", exact: true })
    .click();
  expect(Math.abs((await snapshot(page)).sim.x - saved.sim.x)).toBeLessThan(
    0.1,
  );
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Продолжить день" }),
  ).toBeVisible();
});
test("settings, customization and modal input isolation", async ({ page }) => {
  await start(page);
  await page.getByRole("button", { name: "Пауза" }).click();
  await page.getByRole("button", { name: "Настройки сада" }).click();
  await page.getByLabel("Погода в саду").selectOption("Mist");
  await page.getByLabel("Качество графики").selectOption("low");
  const before = await snapshot(page);
  await page.keyboard.down("w");
  await page.waitForTimeout(200);
  await page.keyboard.up("w");
  expect((await snapshot(page)).sim.x).toBe(before.sim.x);
  await page.getByRole("button", { name: "Закрыть окно" }).click();
  expect((await snapshot(page)).weather).toBe("Mist");
  await page.getByRole("button", { name: "Пауза" }).click();
  await page.getByRole("button", { name: "Твоя маленькая компания" }).click();
  await expect(page.locator("input[type=color]").first()).toBeVisible();
});
test("local reference sanitization, removal, and invalid file error", async ({
  page,
}) => {
  await start(page);
  const remote: string[] = [];
  page.on("request", (r) => {
    if (
      /^https?:/.test(r.url()) &&
      !r.url().startsWith("http://127.0.0.1:5173")
    )
      remote.push(r.url());
  });
  await page.getByRole("button", { name: "Пауза" }).click();
  await page.getByRole("button", { name: "Локальные образцы" }).click();
  const png = await page.locator("canvas").screenshot();
  await page
    .locator("input[type=file][multiple]")
    .first()
    .setInputFiles({ name: "fixture.png", mimeType: "image/png", buffer: png });
  await expect(page.getByAltText("Локальный образец fixture")).toBeVisible();
  expect(
    await page.getByAltText("Локальный образец fixture").getAttribute("src"),
  ).toMatch(/^data:image\/(jpeg|webp)/);
  await page.getByRole("button", { name: "Удалить", exact: true }).click();
  await expect(page.getByAltText("Локальный образец fixture")).toHaveCount(0);
  await page
    .locator("input[type=file][multiple]")
    .first()
    .setInputFiles({
      name: "broken.jpg",
      mimeType: "image/jpeg",
      buffer: Buffer.from("invalid"),
    });
  await expect(page.locator(".toast")).toContainText(
    "браузер не смог прочитать",
  );
  expect(remote).toEqual([]);
});
test("mobile touch movement and lift buttons", async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  await start(page);
  const a = await snapshot(page);
  const pad = await page
    .getByRole("button", { name: "Движение w", exact: true })
    .boundingBox();
  if (!pad) throw Error("Mobile pad missing");
  await page.mouse.move(pad.x + pad.width / 2, pad.y + pad.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(900);
  await page.mouse.up();
  const b = await snapshot(page);
  expect(Math.hypot(a.sim.x - b.sim.x, a.sim.z - b.sim.z)).toBeGreaterThan(0.1);
  await page.screenshot({ path: "artifacts/game-mobile.png" });
  await context.close();
});

test("clearing references after closing an in-progress import cancels old writes", async ({
  page,
}) => {
  await start(page);
  const png = await page.locator("canvas").screenshot();
  await page.evaluate(() => {
    const original = window.createImageBitmap.bind(window);
    (window as any).createImageBitmap = async (...args: any[]) => {
      await new Promise((r) => setTimeout(r, 1200));
      return (original as any)(...args);
    };
  });
  await page.getByRole("button", { name: "Пауза" }).click();
  await page.getByRole("button", { name: "Локальные образцы" }).click();
  await page
    .locator("input[type=file][multiple]")
    .first()
    .setInputFiles([
      { name: "pending-one.png", mimeType: "image/png", buffer: png },
      { name: "pending-two.png", mimeType: "image/png", buffer: png },
    ]);
  await expect(
    page.getByRole("button", { name: "Удалить всё", exact: true }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Закрыть окно" }).click();
  await page.getByRole("button", { name: "Пауза" }).click();
  await page.getByRole("button", { name: "Локальные образцы" }).click();
  await page.getByRole("button", { name: "Удалить всё", exact: true }).click();
  await expect(page.locator(".toast")).toContainText(
    "Локальные образцы удалены",
  );
  await page.waitForTimeout(2800);
  const count = await page.evaluate(
    () =>
      new Promise<number>((resolve, reject) => {
        const request = indexedDB.open("little-wings-local", 1);
        request.onsuccess = () => {
          const db = request.result;
          const r = db
            .transaction("references", "readonly")
            .objectStore("references")
            .count();
          r.onsuccess = () => {
            resolve(r.result);
            db.close();
          };
          r.onerror = () => reject(r.error);
        };
        request.onerror = () => reject(request.error);
      }),
  );
  expect(count).toBe(0);
  await expect(page.getByAltText(/Локальный образец pending/)).toHaveCount(0);
});

test("Escape closes a settings panel even while a range input is focused", async ({
  page,
}) => {
  await start(page);
  await page.getByRole("button", { name: "Пауза" }).click();
  await page.getByRole("button", { name: "Настройки сада" }).click();
  await page.getByLabel("Музыка: громкость").focus();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("time slider changes the actual garden clock using keyboard input", async ({
  page,
}) => {
  await start(page);
  await page.getByRole("button", { name: "Пауза" }).click();
  await page.getByRole("button", { name: "Настройки сада" }).click();
  const clock = page.getByRole("slider", { name: "Время суток", exact: true });
  await clock.focus();
  await page.keyboard.press("End");
  await expect
    .poll(async () => (await snapshot(page)).sim.time)
    .toBeCloseTo(23.9, 1);
  await page.getByRole("button", { name: "Закрыть окно" }).click();
  await expect(page.locator(".world-status")).toContainText("23:54");
});

test("drawn Ghena logo decodes in desktop and mobile menus and HUD", async ({
  page,
}) => {
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/");
    const menu = page.locator(".menu-ghena");
    await expect(menu).toHaveAttribute("src", "/ghena-box-illustration.png");
    await expect(menu).toBeVisible();
    expect(
      await menu.evaluate(
        (el: HTMLImageElement) => el.complete && el.naturalWidth > 0,
      ),
    ).toBe(true);
    await page.getByRole("button", { name: "Начать прогулку" }).click();
    const hud = page.locator(".ghena-mark");
    await expect(hud).toBeVisible();
    await expect(hud).toHaveAttribute("src", "/ghena-box-illustration.png");
    expect(
      await hud.evaluate(
        (el: HTMLImageElement) => el.complete && el.naturalWidth > 0,
      ),
    ).toBe(true);
  }
});

test("a moving airborne bird stays in frame in the close follow camera", async ({
  page,
}) => {
  await start(page);
  await page.keyboard.press("v");
  await page.keyboard.down("s");
  await page.keyboard.down(" ");
  await page.waitForTimeout(1100);
  const s = await snapshot(page);
  expect(s.sim.flying).toBe(true);
  expect(Math.abs(s.camera.birdNdc.x)).toBeLessThan(0.75);
  expect(Math.abs(s.camera.birdNdc.y)).toBeLessThan(0.75);
  expect(s.camera.birdNdc.z).toBeLessThan(1);
  await page.keyboard.up("s");
  await page.keyboard.up(" ");
});
