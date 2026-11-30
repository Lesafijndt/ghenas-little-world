import {test,expect} from '@playwright/test';
const snap=(p:any)=>p.evaluate(()=>(window as any).__LITTLE_WINGS__.snapshot());
async function start(p:any){await p.goto('/');await p.getByRole('button',{name:'Начать прогулку →',exact:true}).click();}
test('Irina tracks continuous flight with one authored head, and pause/photo/reduced motion keep their promises',async({page})=>{
 test.setTimeout(45000);await start(page);
 await page.evaluate(()=>{const api=(window as any).__LITTLE_WINGS__,ir=api.snapshot().actors.find((a:any)=>a.id==='irina');api.teleport(ir.x-250,ir.y)});
 await page.keyboard.down(' ');await page.waitForTimeout(3300);
 await expect.poll(async()=>(await snap(page)).humanMotion.gazePoseId).toBe('left-profile');
 await page.keyboard.down('d');await page.waitForTimeout(1700);await page.keyboard.up('d');await page.waitForTimeout(1400);await page.keyboard.up(' ');
 await expect.poll(async()=>(await snap(page)).humanMotion.gazePoseId).toBe('right-profile');
 const looking=(await snap(page)).humanMotion;expect(looking.priority).toBe('bird');expect(looking.poseBlend).toBe(1);
 await page.getByRole('button',{name:'Открыть паузу'}).click();const paused=(await snap(page)).humanMotion;await page.waitForTimeout(250);expect((await snap(page)).humanMotion).toEqual(paused);
 await page.getByRole('button',{name:'Продолжить прогулку',exact:true}).click();await page.keyboard.press('f');expect((await snap(page)).photo).toBe(true);
 await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));const photo=(await snap(page)).humanMotion;const png=await page.locator('canvas').evaluate((c:any)=>c.toDataURL());await page.waitForTimeout(200);
 expect((await snap(page)).humanMotion).toEqual(photo);expect(await page.locator('canvas').evaluate((c:any)=>c.toDataURL())).toBe(png);
 await page.keyboard.press('Escape');await page.getByRole('button',{name:'Открыть паузу'}).click();await page.getByRole('button',{name:'Настройки сада',exact:true}).click();await page.getByLabel('Меньше движения').check();await page.getByRole('button',{name:'Готово',exact:true}).click();
 await page.waitForTimeout(150);const clock=(await snap(page)).humanMotion.clock;await page.waitForTimeout(250);const reduced=(await snap(page)).humanMotion;
 expect(reduced.clock).toBe(clock);expect([reduced.seatLean,reduced.weightShift,reduced.handGesture,reduced.breath,reduced.blinkFactor]).toEqual([0,0,0,0,0]);
});
test('authored gaze follows the reserved bird, holds an affectionate action and blinks without changing its head angle',async({page})=>{
 await start(page);await page.evaluate(()=>{const api=(window as any).__LITTLE_WINGS__,ir=api.snapshot().actors.find((a:any)=>a.id==='irina');api.teleport(ir.x-40,ir.y);api.trigger('totosha-owner')});
 await expect.poll(async()=>(await snap(page)).humanMotion.attentionId,{timeout:5000}).toBe('totosha');
 await page.keyboard.press('e');await page.getByRole('button',{name:'Почесать хохолок',exact:true}).click();
 await expect.poll(async()=>(await snap(page)).humanMotion.attentionId).toBe('ghena');expect((await snap(page)).humanMotion.priority).toBe('action');
 await expect.poll(async()=>(await snap(page)).humanMotion.gazePoseId).toBe('down-right');
 const observed=await page.waitForFunction(()=>{const m=(window as any).__LITTLE_WINGS__.snapshot().humanMotion;return m.blinkFactor>.2?m:false},null,{polling:'raf',timeout:8500});
 const blink:any=await observed.jsonValue();expect(blink.gazePoseId).toBe('down-right');expect(blink.poseBlend).toBe(1);
});

test('mobile illustration compacts on visit time, leaves the living head visible and can be pinned open',async({page})=>{
 await page.setViewportSize({width:390,height:844});await start(page);
 await page.evaluate(()=>{const api=(window as any).__LITTLE_WINGS__,a=api.snapshot().actors.find((a:any)=>a.id==='irina');api.teleport(a.x-40,a.y)});
 await page.keyboard.press('e');await page.getByRole('button',{name:'Посидеть на руке',exact:true}).click();
 expect((await snap(page)).illustrationCompact).toBe(false);
 await page.keyboard.press('f');await page.waitForTimeout(500);expect((await snap(page)).illustrationCompact).toBe(false);await page.keyboard.press('Escape');
 await expect(page.getByRole('button',{name:'Показать рисунок',exact:true})).toBeVisible({timeout:6000});
 const s=await snap(page),head=s.humanHeads.find((h:any)=>h.id==='irina').rect;
 const button=(await page.getByRole('button',{name:'Показать рисунок',exact:true}).boundingBox())!;
 expect(head.y+head.height).toBeLessThan(button.y-100);
 await page.getByRole('button',{name:'Показать рисунок',exact:true}).click();expect((await snap(page)).illustrationMode).toBe('expanded');
 await page.waitForTimeout(350);expect((await snap(page)).illustrationCompact).toBe(false);
 await page.getByRole('button',{name:'Свернуть рисунок',exact:true}).click();expect((await snap(page)).illustrationCompact).toBe(true);
 await page.getByRole('button',{name:'Открыть паузу'}).click();const elapsed=(await snap(page)).visit.elapsed;await page.waitForTimeout(200);expect((await snap(page)).visit.elapsed).toBe(elapsed);
 await page.getByRole('button',{name:'Продолжить прогулку',exact:true}).click();await page.keyboard.press('e');expect((await snap(page)).visit).toBeNull();
 await page.keyboard.press('e');await page.getByRole('button',{name:'Тихо перекликнуться',exact:true}).click();expect((await snap(page)).illustrationMode).toBe('auto');expect((await snap(page)).illustrationCompact).toBe(false);
 await page.getByRole('button',{name:'Оставить рисунок открытым',exact:true}).click();expect((await snap(page)).illustrationMode).toBe('expanded');
});

test('pause immediately freezes camera and zoom easing, then resume and photo behave correctly',async({page})=>{
 await start(page);
 await page.keyboard.down('d');await page.waitForTimeout(180);await page.keyboard.up('d');
 await page.keyboard.press('+');await page.getByRole('button',{name:'Открыть паузу'}).click();
 await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 const frozen=await page.locator('canvas').evaluate((c:any)=>c.toDataURL());
 await page.waitForTimeout(250);expect(await page.locator('canvas').evaluate((c:any)=>c.toDataURL())).toBe(frozen);
 await page.getByRole('button',{name:'Продолжить прогулку',exact:true}).click();await page.waitForTimeout(180);
 expect(await page.locator('canvas').evaluate((c:any)=>c.toDataURL())).not.toBe(frozen);
 await page.keyboard.press('f');await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 const photo=await page.locator('canvas').evaluate((c:any)=>c.toDataURL());await page.waitForTimeout(250);
 expect(await page.locator('canvas').evaluate((c:any)=>c.toDataURL())).toBe(photo);
});
