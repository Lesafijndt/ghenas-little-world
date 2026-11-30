import { test, expect } from "@playwright/test";
const snap = (p: any) =>
  p.evaluate(() => (window as any).__LITTLE_WINGS__.snapshot());
async function start(p: any) {
  await p.goto("/");
  await p
    .getByRole("button", { name: "Начать прогулку →", exact: true })
    .click();
  await expect
    .poll(async () => (await snap(p)).art.includes("garden"))
    .toBe(true);
}
test("illustrated default branding, movement, flight, photo, pause and separate save", async ({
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
  await page.getByRole("button", { name: "Начать прогулку →" }).click();
  const before = await snap(page);
  await page.keyboard.down("d");
  await page.waitForTimeout(600);
  await page.keyboard.up("d");
  expect((await snap(page)).sim.x).toBeGreaterThan(before.sim.x + 45);
  await page.keyboard.down(" ");
  await page.waitForTimeout(900);
  await page.keyboard.up(" ");
  expect((await snap(page)).sim.height).toBeGreaterThan(80);
  await page.keyboard.press("f");
  const frozen = await snap(page);
  await page.waitForTimeout(350);
  expect((await snap(page)).sim.elapsed).toBe(frozen.sim.elapsed);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "↓ Сохранить снимок" }).click();
  expect((await download).suggestedFilename()).toBe("little-wings-garden.png");
  await page.getByRole("button", { name: "Выйти из фоторежима" }).click();
  await page.keyboard.down("q");
  await page.waitForTimeout(1500);
  await page.keyboard.up("q");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Сохранить", exact: true }).click();
  await page.getByRole("button", { name: "Загрузить", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("✧ С возвращением!");
  expect(
    await page.evaluate(
      () => !!localStorage.getItem("little-wings-storybook-v1"),
    ),
  ).toBe(true);
});
test("real keyboard route reaches Irina, affectionate photo pause, cancellation and completed meeting", async ({
  page,
}) => {
  test.setTimeout(60000);
  await start(page);
  await page.keyboard.down(" ");
  await page.keyboard.down("d");
  await page.waitForFunction(
    () => (window as any).__LITTLE_WINGS__.snapshot().sim.x > 3100,
  );
  await page.keyboard.up("d");
  await page.keyboard.down("w");
  await page.waitForFunction(
    () => (window as any).__LITTLE_WINGS__.snapshot().sim.y < 1100,
  );
  await page.keyboard.up("w");
  await page.keyboard.up(" ");
  await page.keyboard.down("q");
  await page.waitForFunction(
    () => (window as any).__LITTLE_WINGS__.snapshot().sim.height === 0,
  );
  await page.keyboard.up("q");
  await page.keyboard.press("e");
  await expect(
    page.getByRole("heading", { name: "Ирина рядом" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Почесать хохолок" }).click();
  await page.waitForTimeout(800);
  await page.keyboard.press("f");
  const a = (await snap(page)).visit.elapsed;
  await page.waitForTimeout(300);
  expect((await snap(page)).visit.elapsed).toBe(a);
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  expect((await snap(page)).visit).toBeNull();
  await page.keyboard.press("e");
  await page.getByRole("button", { name: "Поцелуй", exact: true }).click();
  await expect
    .poll(async () => (await snap(page)).sim.completed, { timeout: 10000 })
    .toBe(true);
  expect((await snap(page)).sim.met).toContain("irina");
});
test("authored discoveries, Latin cat encounters and private reference errors", async ({
  page,
}) => {
  test.setTimeout(100000);
  await start(page);
  for (const [x, y] of [
    [240, 1510],
    [2930, 1070],
    [2330, 700],
    [1240, 1100],
    [1530, 1430],
    [400, 820],
    [2230, 1230],
    [2560, 1240],
    [600, 850],
    [800, 1060],
    [1680, 780],
    [3160, 1080],
  ]) {
    await page.evaluate(
      ([x, y]) => (window as any).__LITTLE_WINGS__.teleport(x, y),
      [x, y],
    );
    await page.waitForTimeout(60);
  }
  expect((await snap(page)).sim.found).toHaveLength(12);
  for (const [id, name, x, y] of [
    ["huigi", "Huigi", 1120, 1110],
    ["silvestru", "Silvestru", 1270, 1050],
    ["ksiusha", "Ksiusha", 1400, 1170],
    ["niunea", "Niunea", 1330, 1300],
    ["kesha", "Kesha", 1510, 1120],
    ["suzi", "Suzi", 1600, 1150],
    ["felix", "Felix", 1480, 1310],
  ]) {
    await page.evaluate((id) => {
      const api = (window as any).__LITTLE_WINGS__,
        a = api.snapshot().actors.find((a: any) => a.id === id);
      api.teleport(a.x, a.y);
    }, id);
    await page.keyboard.press("e");
    await expect(
      page.getByRole("heading", { name: name as string, exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Поздороваться", exact: true })
      .click();
    await expect
      .poll(async () => (await snap(page)).sim.met, { timeout: 10000 })
      .toContain(id);
  }
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Личные фото и записи" }).click();
  const inputs = page.locator("input[type=file]");
  await inputs.first().setInputFiles({
    name: "bad.png",
    mimeType: "image/png",
    buffer: Buffer.from("broken"),
  });
  await expect(page.locator(".book-toast")).toContainText(
    /не удалось|не поддерживает|не смог прочитать/i,
  );
});
test("mobile movement and touch flight plus settings input isolation", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await start(page);
  const initial = (await snap(page)).sim.x;
  const right = page.getByRole("button", { name: "→", exact: true });
  const box = (await right.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(600);
  await page.mouse.up();
  expect((await snap(page)).sim.x).toBeGreaterThan(initial + 40);
  const lift = page.getByRole("button", { name: "Взлететь", exact: true });
  const l = (await lift.boundingBox())!;
  await page.mouse.move(l.x + l.width / 2, l.y + l.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(650);
  await page.mouse.up();
  expect((await snap(page)).sim.height).toBeGreaterThan(50);
  await page.getByRole("button", { name: "Открыть паузу" }).click();
  await page.getByRole("button", { name: "Настройки сада" }).click();
  const frozen = (await snap(page)).sim.x;
  await page.getByLabel("Время суток").fill("21");
  await page.keyboard.press("d");
  await page.waitForTimeout(250);
  expect((await snap(page)).sim.x).toBe(frozen);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
test("required illustration failure is recoverable; new cast and Cucosane house are real scene assets", async ({
  page,
}) => {
  await page.route("**/storybook/ghena.webp", (route) => route.abort());
  await page.goto("/");
  await expect(page.getByRole("alert")).toContainText(
    "Некоторые иллюстрации не загрузились",
  );
  await expect(
    page.getByRole("button", { name: "Начать прогулку →", exact: true }),
  ).toBeDisabled();
  await page.unroute("**/storybook/ghena.webp");
  await page.getByRole("button", { name: "Попробовать снова" }).click();
  await page
    .getByRole("button", { name: "Начать прогулку →", exact: true })
    .click();
  for (const id of [
    "cucosane",
    "totosha",
    "suzi",
    "felix",
    "hedgehog",
    "huigi-funny",
    "house",
  ])
    expect((await snap(page)).art).toContain(id);
  await page.evaluate(() =>
    (window as any).__LITTLE_WINGS__.teleport(920, 990),
  );
  await page.keyboard.press("e");
  await expect(
    page.getByRole("heading", { name: "Cucosane", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Закрыть окно" }).click();
  await page.evaluate(() =>
    (window as any).__LITTLE_WINGS__.teleport(850, 1030),
  );
  await page.keyboard.press("e");
  await expect(page.locator(".book-toast")).toContainText(
    "Собственный домик Cucosane",
  );
});
test("three distinct illustrated encounters preserve their complete paused scene", async ({
  page,
}) => {
  await start(page);
  const portraits: string[] = [];
  for (const label of ["Почесать хохолок", "Поцелуй", "Посидеть на руке"]) {
    await page.evaluate(() => {
      const api = (window as any).__LITTLE_WINGS__,
        a = api.snapshot().actors.find((a: any) => a.id === "irina");
      api.teleport(a.x - 40, a.y);
    });
    await page.keyboard.press("e");
    await page.getByRole("button", { name: label, exact: true }).click();
    await page.waitForTimeout(2500);
    await page.keyboard.press("f");
    await page.waitForTimeout(80);
    const before = (await snap(page)).sim.elapsed;
    portraits.push(
      await page.evaluate(() => {
        const api = (window as any).__LITTLE_WINGS__,
          r = api.snapshot().visitFaceRect,
          c = document.createElement("canvas"),
          source = document.querySelector("canvas")!;
        c.width = r.width;
        c.height = r.height;
        c.getContext("2d")!.drawImage(
          source,
          r.x * devicePixelRatio,
          r.y * devicePixelRatio,
          r.width * devicePixelRatio,
          r.height * devicePixelRatio,
          0,
          0,
          r.width,
          r.height,
        );
        return c.toDataURL();
      }),
    );
    expect((await snap(page)).visitPortrait).toMatch(
      /\/storybook\/veiled-scene-(scratch|kiss|hand)\.webp$/,
    );
    await page.waitForTimeout(180);
    expect((await snap(page)).sim.elapsed).toBe(before);
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    expect((await snap(page)).visit).toBeNull();
  }
  expect(new Set(portraits).size).toBeGreaterThanOrEqual(2);
});
test("species menus and eight Irina sequences freeze targets, cancel safely and remember completed moments", async ({
  page,
}) => {
  test.setTimeout(100000);
  await start(page);
  for (const id of [
    "huigi",
    "riki",
    "hen1",
    "cucosane",
    "hedgehog",
    "totosha",
  ]) {
    await page.evaluate((id) => {
      const api = (window as any).__LITTLE_WINGS__,
        a = api.snapshot().actors.find((a: any) => a.id === id);
      api.teleport(a.x, a.y);
    }, id);
    await page.keyboard.press("e");
    const dialog = page.getByRole("dialog");
    await expect(dialog.locator(".menu-buttons button")).toHaveCount(
      id === "riki" ? 4 : 3,
    );
    await dialog.locator(".menu-buttons button").first().click();
    await expect.poll(async () => (await snap(page)).visit?.targetId).toBe(id);
    const first = (await snap(page)).actors.find((a: any) => a.id === id);
    await page.waitForTimeout(250);
    const second = (await snap(page)).actors.find((a: any) => a.id === id);
    expect(second.x).toBeCloseTo(first.x, 5);
    expect(second.y).toBeCloseTo(first.y, 5);
    await page.keyboard.press("Escape");
    expect((await snap(page)).visit).toBeNull();
  }
  const labels = [
    "Почесать хохолок",
    "Поцелуй",
    "Посидеть на руке",
    "Зёрнышко с ладони",
    "Тихо перекликнуться",
    "Вздремнуть рядом",
    "Поздороваться",
    "Потянуться на ладони",
  ];
  for (const label of labels) {
    await page.evaluate(() => {
      const api = (window as any).__LITTLE_WINGS__,
        a = api.snapshot().actors.find((a: any) => a.id === "irina");
      api.teleport(a.x - 40, a.y);
    });
    await page.keyboard.press("e");
    await page
      .getByRole("dialog")
      .getByRole("button", { name: label, exact: true })
      .click();
    await expect.poll(async () => (await snap(page)).visit?.label).toBe(label);
    const sceneKind = ["scratch", "kiss", "hand", "feed", "whisper", "nap", "greet", "stretch"][labels.indexOf(label)];
    expect((await snap(page)).visitPortrait).toBe(`/storybook/veiled-scene-${sceneKind}.webp`);
    await page.keyboard.press("f");
    const elapsed = (await snap(page)).visit.elapsed;
    await page.waitForTimeout(100);
    expect((await snap(page)).visit.elapsed).toBe(elapsed);
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
  }
  await page.keyboard.press("e");
  await page
    .getByRole("button", { name: "Зёрнышко с ладони", exact: true })
    .click();
  await expect
    .poll(async () => (await snap(page)).sim.memories, { timeout: 10000 })
    .toContain("irina:feed");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Сохранить", exact: true }).click();
  await page.getByRole("button", { name: "Загрузить", exact: true }).click();
  expect((await snap(page)).visit).toBeNull();
  expect((await snap(page)).sim.memories).toContain("irina:feed");
  expect((await snap(page)).sim.height).toBe(0);
});

test("reserved modifiers never issue gameplay commands or suppress browser shortcuts; Q lands", async ({ page }) => {
  await start(page);
  await page.keyboard.down(' ');await page.waitForTimeout(1000);await page.keyboard.up(' ');
  expect((await snap(page)).sim.height).toBeGreaterThan(70);
  for(const modifier of ['ctrlKey','metaKey','altKey']) {
    const result=await page.evaluate((modifier)=>{
      const events=['w','q','e','f','c','Escape',' '].map(key=>{
        const e=new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true,[modifier]:true});window.dispatchEvent(e);return e.defaultPrevented;
      });return events;
    },modifier);
    expect(result).toEqual(Array(7).fill(false));
    const state=await snap(page);expect(state.panel).toBe(null);expect(state.photo).toBe(false);expect(state.visit).toBe(null);
  }
  await page.keyboard.down('d');await page.waitForTimeout(250);
  await page.evaluate(()=>window.dispatchEvent(new KeyboardEvent('keydown',{key:'Control',ctrlKey:true,bubbles:true,cancelable:true})));
  await page.waitForTimeout(700);const a=(await snap(page)).sim.x;await page.waitForTimeout(400);const b=(await snap(page)).sim.x;
  expect(Math.abs(b-a)).toBeLessThan(3);await page.keyboard.up('d');
  await page.keyboard.down('q');await page.waitForTimeout(3000);await page.keyboard.up('q');expect((await snap(page)).sim.height).toBe(0);
});

test("background Totosha visits the palm, freezes in photo and yields continuously to Ghena", async ({page}) => {
  await start(page);
  await page.evaluate(()=>{const api=(window as any).__LITTLE_WINGS__,ir=api.snapshot().actors.find((a:any)=>a.id==='irina');api.teleport(ir.x-40,ir.y);api.trigger('totosha-owner')});
  await expect.poll(async()=>(await snap(page)).ownerAttention.visit?.phase,{timeout:10000}).toBe('contact');
  await page.keyboard.press('f');const frozen=(await snap(page)).ownerAttention;
  await page.waitForTimeout(250);expect((await snap(page)).ownerAttention).toEqual(frozen);await page.keyboard.press('Escape');
  await page.keyboard.press('e');await page.getByRole('button',{name:'Посидеть на руке',exact:true}).click();
  await expect.poll(async()=>(await snap(page)).ownerAttention.visit?.phase).toBe('depart');
  expect((await snap(page)).visit?.targetId).toBe('irina');await page.keyboard.press('Escape');expect((await snap(page)).visit).toBeNull();
});

test("Irina chores reserve the real dog and yield to encounters without position jumps; load clears temporary routines",async({page})=>{
 await start(page);await page.evaluate(()=> (window as any).__LITTLE_WINGS__.trigger('household:wash'));
 await expect.poll(async()=>(await snap(page)).household.visit?.phase,{timeout:10000}).toBe('contact');
 const chore=(await snap(page)).household.visit;expect(chore.guests).toEqual(['riki']);
 await page.evaluate(()=>{const api=(window as any).__LITTLE_WINGS__,a=api.snapshot().householdPositions.irina;api.teleport(a.x+40,a.y)});
 await page.keyboard.press('e');await page.getByRole('heading',{name:'Ирина рядом',exact:true}).waitFor();
 await page.getByRole('button',{name:'Посидеть на руке',exact:true}).click();expect((await snap(page)).visit?.targetId).toBe('irina');const t=(await snap(page)).household.visit.elapsed;
 await page.waitForTimeout(300);expect((await snap(page)).household.visit.elapsed).toBe(t);
 await page.keyboard.press('f');expect((await snap(page)).photo).toBe(true);const frozen=(await snap(page)).household;await page.waitForTimeout(180);expect((await snap(page)).household).toEqual(frozen);
 await page.keyboard.press('Escape');await page.keyboard.press('Escape');expect((await snap(page)).visit).toBeNull();
 await page.getByRole('button',{name:'Открыть паузу'}).click();await page.getByRole('button',{name:'Сохранить',exact:true}).click();await page.getByRole('button',{name:'Загрузить',exact:true}).click();
 expect((await snap(page)).household.visit).toBeNull();expect((await snap(page)).ownerAttention.visit).toBeNull();
});
