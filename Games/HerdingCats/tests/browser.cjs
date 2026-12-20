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
async function grid(page) {
  const b=await page.locator("#board").boundingBox();
  return (x,y)=>[b.x+(26+x*32)*b.width/436,b.y+(66+y*32)*b.height/252];
}
async function screenshot(page,name) {
  if(process.env.HERD_SHOTS) await page.screenshot({path:process.env.HERD_SHOTS+"/"+name+".png"});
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
  const session=await page.context().newCDPSession(page);
  async function touch(type,col) {
    const [x,y]=point(col,3);
    await session.send("Input.dispatchTouchEvent",{type,touchPoints:type==="touchEnd"?[]:[{x,y}]});
  }
  await touch("touchStart",2);
  await touch("touchMove",10);
  await page.getByText("Next level").waitFor();
  await touch("touchEnd",10);
  await page.getByText("Next level").tap();
  for(const [width,height] of [[320,568],[390,844],[667,375],[844,390],[1024,768]]) {
    await page.setViewportSize({width,height});
    await page.waitForTimeout(160);
    await screenshot(page,"mobile"+width);
    const fits=await page.evaluate(()=>[...document.querySelectorAll("header,nav,main,.guide,#board")].every(el=>{
      const r=el.getBoundingClientRect();
      return r.x>=0 && r.right<=innerWidth+1 && r.y>=0 && r.bottom<=innerHeight+1;
    }));
    assert(fits,"viewport overflow "+width+"x"+height);
  }
  await page.close();
  console.log("Touch inspection, dragging and responsive layouts OK");
}

(async()=>{
  const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||"chrome",headless:true});
  try {
    await Promise.all([desktop(browser),mobile(browser)]);
    assert.deepEqual(errors,[]);
  } finally {
    await browser.close();
  }
})().catch(e=>{console.error(e,errors);process.exitCode=1});
