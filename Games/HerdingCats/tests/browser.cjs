// Optional smoke test with Playwright against a local static server.
const assert = require("node:assert/strict");
const {chromium} = require("playwright");
const url=process.argv[2] || "http://127.0.0.1:8071/";
const errors=[];
function observe(page) {
  page.on("pageerror",e=>errors.push(e.message));
  page.on("response",r=>{if(r.status()>=400) errors.push(r.url()+" "+r.status());});
  page.setDefaultTimeout(8000);
}
async function grid(page,portrait=false) {
  const b=await page.locator("#board").boundingBox();
  if (portrait) return (x,y)=>[b.x+(26+(5-y)*32)*b.width/212,b.y+(66+x*32)*b.height/476];
  return (x,y)=>[b.x+(26+x*32)*b.width/436,b.y+(66+y*32)*b.height/252];
}
async function drag(page,from,to) {
  const session=await page.context().newCDPSession(page);
  for (const [type,[x,y]] of [["touchStart",from],["touchMove",to]]) {
    await session.send("Input.dispatchTouchEvent",{type,touchPoints:[{x,y}]});
  }
  await page.getByText("Next level").waitFor();
  await session.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
  await session.detach();
}
async function screenshot(page,name) {
  if(process.env.HERD_SHOTS) await page.screenshot({path:process.env.HERD_SHOTS+"/"+name+".png",animations:"disabled"});
}

async function desktop(browser) {
  const page=await browser.newPage({viewport:{width:1366,height:836}});
  observe(page);
  await page.goto(url);
  const button=name=>page.getByRole("button",{name,exact:true}).click();
  const expectText=text=>page.getByText(text,{exact:false}).first().waitFor();
  await expectText("Follow the Dot");
  await screenshot(page,"ready");
  const point=await grid(page);
  await page.mouse.click(...point(2,3));
  await expectText("Curious");
  await page.waitForTimeout(200);
  await screenshot(page,"bio");
  await button("Back to the room");
  await page.mouse.move(...point(2.72,3.18));
  await page.mouse.down();
  await expectText("5 seconds");
  await page.mouse.move(...point(4.63,2.47));
  await page.waitForTimeout(350);
  await screenshot(page,"chase");
  await page.mouse.up();
  await expectText("Off she goes!");
  await button("Restart level");
  await page.mouse.move(...point(2.88,3));
  await page.keyboard.down("Shift");
  await page.mouse.move(...point(11,3));
  await expectText("Next level");
  await page.keyboard.up("Shift");
  await page.waitForTimeout(250);
  await screenshot(page,"victory");
  await button("Next level");
  await expectText("Double Trouble");
  await page.mouse.click(...point(2.12,4.81));
  await expectText("Spots the laser within 2 cells.");
  await button("Back to the room");
  await page.mouse.move(...point(1,1));
  await page.mouse.down();
  await page.mouse.move(...point(11,2),{steps:8});
  await expectText("1 / 2");
  await page.mouse.up();
  await page.mouse.move(...point(2,3.45));
  await page.mouse.down();
  await page.mouse.move(...point(10,3),{steps:5});
  await expectText("Next level");
  await page.mouse.up();
  await button("Next level");
  await expectText("If I Fits");
  await page.mouse.move(...point(1.8,2));
  await page.mouse.down();
  await page.mouse.move(...point(9,2));
  await page.waitForTimeout(2550);
  await page.mouse.up();
  await expectText("A cozy cat");
  await screenshot(page,"box");
  await button("Pause");
  await button("Resume");
  await button("Music");
  await button("Sound effects");
  await page.reload();
  await expectText("If I Fits");
  assert.equal(await page.locator("#music").getAttribute("aria-pressed"),"false");
  assert.equal(await page.locator("#effects").getAttribute("aria-pressed"),"false");
  await button("Choose a level");
  assert.equal(await page.locator(".map .done").count(),2);
  const count=await page.locator(".map button").count();
  for(let i=0;i<count;i++) {
    await page.locator(".map button").nth(i).click();
    await page.locator("#level[data-number='"+String(i+1).padStart(2,"0")+"']").waitFor();
    if(i===23) await expectText("0 / 7");
    await button("Choose a level");
  }
  await page.locator(".map button").first().click();
  await button("How to play");
  await button("QR code");
  await page.locator("#qr").evaluate(img=>img.decode());
  assert.equal(await page.locator(".share a").getAttribute("href"),"https://ofria.com/Games/HerdingCats");
  await screenshot(page,"share");
  await button("Back");
  await page.keyboard.press("Escape");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.down("Space");
  await page.keyboard.down("ArrowRight");
  await page.waitForTimeout(1700);
  await page.keyboard.up("ArrowRight");
  await expectText("Next level");
  await page.keyboard.up("Space");
  await page.close();
  console.log("Desktop mouse, keyboard, tutorial, boxes, dialogs, settings, saves and room picker OK");
}

async function mobile(browser) {
  const page=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
  observe(page);
  await page.goto(url);
  await page.getByText("Touch and hold").waitFor();
  const point=await grid(page);
  await page.touchscreen.tap(...point(2,3));
  await page.getByText("Curious").waitFor();
  await page.locator("#close").tap();
  await drag(page,point(2,3),point(10,3));
  await page.getByText("Next level").tap();
  for(const [width,height] of [[320,480],[320,568],[390,844],[667,375],[844,390],[1024,768]]) {
    await page.setViewportSize({width,height});
    await page.waitForTimeout(160);
    await screenshot(page,"mobile"+width);
    const fits=await page.evaluate(()=>[...document.querySelectorAll("header,nav,main,.guide,#board,#fullscreen")].every(el=>{
      const r=el.getBoundingClientRect();
      return r.x>=0 && r.right<=innerWidth+1 && r.y>=0 && r.bottom<=innerHeight+1;
    }));
    assert(fits,"viewport overflow "+width+"x"+height);
  }
  await page.close();
  console.log("Touch inspection, dragging and responsive layouts OK");
}

async function fullscreen(browser) {
  const page=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
  observe(page);
  await page.goto(url);
  await page.getByText("Touch and hold").waitFor();
  const tap=name=>page.getByRole("button",{name,exact:true}).tap();
  const board=page.locator("#board");
  const before=await board.boundingBox();
  await tap("Full screen");
  await page.waitForFunction(()=>document.fullscreenElement===document.documentElement);
  const after=await board.boundingBox();
  assert(after.height/476 > 1.6*before.width/436,"portrait tiles should be much larger");
  await screenshot(page,"portrait-play");
  const portrait=await grid(page,true);
  await page.touchscreen.tap(...portrait(2,3));
  await page.getByText("Curious").waitFor();
  await tap("Back to the room");
  await drag(page,portrait(2,3),portrait(10,3));
  await tap("Next level");
  await page.getByText("Double Trouble").waitFor();
  await tap("Pause");
  await tap("Resume");
  for (const [width,height] of [[320,568],[430,932],[568,320],[667,375],[844,390]]) {
    await page.setViewportSize({width,height});
    await page.waitForFunction(()=>document.querySelector("#board").width===(innerWidth<innerHeight?424:872));
    await screenshot(page,"expanded"+width);
    const fits=await page.evaluate(()=>[...document.querySelectorAll("#board,#pause,#restart,#fullscreen,#count")].every(el=>{
      const r=el.getBoundingClientRect();
      return r.width>0 && r.height>0 && r.x>=0 && r.right<=innerWidth+1 && r.y>=0 && r.bottom<=innerHeight+1;
    }));
    assert(fits,"expanded viewport overflow "+width+"x"+height);
  }
  const wide=await grid(page);
  await page.touchscreen.tap(...wide(2,5));
  await page.getByText("Energetic").waitFor();
  await tap("Back to the room");
  await page.evaluate(()=>document.exitFullscreen());
  await page.locator("html:not(.expanded)").waitFor();
  await page.setViewportSize({width:390,height:844});
  // Browsers without native fullscreen should still enlarge the room.
  await page.evaluate(()=>{document.documentElement.requestFullscreen=undefined;});
  await tap("Full screen");
  await page.locator("#board[width='424']").waitFor();
  await page.touchscreen.tap(...portrait(2,5));
  await page.getByText("Energetic").waitFor();
  await tap("Back to the room");
  await tap("Pause");
  await tap("Levels");
  const levels=page.locator(".map button");
  for(let i=await levels.count()-1;i>=0;i--) {
    await levels.nth(i).click();
    if(i===23) await screenshot(page,"portrait-seven");
    if(i) await page.keyboard.press("l");
  }
  await tap("Exit full screen");
  assert.equal((await board.boundingBox()).width,before.width);
  await page.keyboard.press("f");
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("html.expanded,dialog[open]").count(),0);
  await page.close();
  console.log("Native and fallback full screen, rotation, portrait rooms, tapping and dragging OK");
}

(async()=>{
  const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||"chrome",headless:true});
  try {
    await Promise.all([desktop(browser),mobile(browser),fullscreen(browser)]);
    assert.deepEqual(errors,[]);
  } finally {
    await browser.close();
  }
})().catch(e=>{console.error(e,errors);process.exitCode=1});
