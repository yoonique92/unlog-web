// Read-only browser smoke tests of the generated Pages preview, never production.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { join } from "node:path";
const require = createRequire(join(process.env.RUNNER_TEMP, "unlog-browser", "package.json"));
const { chromium } = require("playwright");
const base = "http://127.0.0.1:4173/unlog-web/";
const browser = await chromium.launch();
const failures = [];
const viewports = [{ width: 390, height: 844 }, { width: 1440, height: 900 }];
async function check(label, run) {
  try { await run(); console.log("PASS " + label); }
  catch (error) { failures.push(label); console.error("FAIL " + label + ": " + error.message); }
}
async function loaded(image) {
  await image.waitFor({ state: "visible" });
  await image.evaluate(el => el.decode());
  assert.ok(await image.evaluate(el => el.naturalWidth > 0), "image did not load");
}
try {
  for (const viewport of viewports) {
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("response", r => {
      if (r.url().startsWith(base) && r.status() >= 400 && /\/(?:image|font|_next)\//.test(r.url())) errors.push(r.status() + " " + r.url());
    });
    const open = async path => {
      const res = await page.goto(base + path, { waitUntil: "networkidle" });
      assert.ok(res?.ok(), "HTTP error for " + path);
    };
    const tag = viewport.width + "x" + viewport.height + " ";
    await check(tag + "home / assets / blink / fortune dialog and route", async () => {
      await open("");
      await loaded(page.locator('img[src*="home-outdoor.webp"]').first());
      await loaded(page.locator('[data-day-pillar] img').first());
      assert.ok(await page.locator('[data-day-pillar] [style*="mask-image"]').first().evaluate(el => getComputedStyle(el).animationName !== "none"), "blink animation missing");
      await page.getByRole("link", { name: "로그하우스" }).waitFor();
      await page.getByText("TEST 버전", { exact: true }).waitFor();
      await page.getByRole("button", { name: "오늘의 운세", exact: true }).click();
      const dialog = page.getByRole("dialog", { name: "오늘의 운세" });
      await dialog.waitFor();
      await loaded(dialog.locator('img[src*="fortune-result-orb.webp"]'));
      await dialog.getByRole("button", { name: "운세 결과 닫기" }).click();
      await dialog.waitFor({ state: "hidden" });
      await page.getByRole("button", { name: "오늘의 운세", exact: true }).click();
      await dialog.getByRole("button", { name: "자세히 보기" }).click();
      await page.waitForURL(/\/today\/?$/);
    });
    await check(tag + "house / diary / mood / tabs / calendar", async () => {
      await open("house/");
      await loaded(page.locator('img[src*="loghouse-interior-oak.webp"]').first());
      await page.getByRole("button", { name: "오늘의 기록", exact: true }).click();
      const dialog = page.getByRole("dialog");
      await dialog.waitFor();
      await loaded(dialog.locator('img[src*="diary-popup.webp"]'));
      const values = await dialog.evaluate(el => {
        const panel = el.querySelector('[class*="DiaryDialog_panel"]');
        return { height: Number.parseFloat(el.style.getPropertyValue("--log-panel-height")), panelHeight: panel?.getBoundingClientRect().height ?? 0 };
      });
      assert.ok(Number.isFinite(values.height) && values.height > 0, "invalid calculated diary panel height");
      assert.ok(values.panelHeight > 0, "no rendered diary panel");
      assert.equal(await dialog.getByRole("radio").count(), 8);
      await dialog.getByRole("radio", { name: "평온해" }).click();
      await dialog.getByRole("button", { name: "기록하기", exact: true }).click();
      await dialog.getByRole("tab", { name: "지난 기록" }).waitFor();
      await dialog.getByText("감정만 기록해둔 상태야").waitFor();
      await dialog.getByRole("button", { name: "이전 달" }).click();
      await dialog.getByRole("tab", { name: "오늘의 기록" }).click();
      await dialog.getByRole("tab", { name: "지난 기록" }).click();
      const historyHeight = await dialog.evaluate(el => Number.parseFloat(el.style.getPropertyValue("--log-panel-height")));
      assert.ok(Number.isFinite(historyHeight) && historyHeight > 0, "invalid history panel height");
      await dialog.getByRole("button", { name: "기록 팝업 닫기" }).click();
    });
    await check(tag + "friends / five images / count / invite / list / popup", async () => {
      await open("friends/");
      await page.getByRole("heading", { name: "오늘의 찰떡 궁합" }).waitFor();
      await page.getByRole("heading", { name: "친구 5", exact: true }).waitFor();
      await page.getByRole("button", { name: "+ 친구 초대" }).waitFor();
      for (const name of ["푸름", "해나", "토리", "은결", "하람"]) {
        const image = page.locator('img[alt="' + name + '"][src*="preview-v2/"]').first();
        await loaded(image);
      }
      await page.getByRole("button", { name: "궁합 확인하기", exact: true }).waitFor();
      await page.getByRole("region", { name: "친구 목록" }).getByRole("button", { name: /^푸름/ }).click();
      await page.getByRole("button", { name: "오늘의 궁합 확인하기" }).waitFor();
      await page.getByRole("button", { name: "×", exact: true }).click();
    });
    await check(tag + "saju / computed card geometry / content / detail navigation", async () => {
      await open("saju/");
      const banner = page.locator('section').filter({ has: page.getByRole("button", { name: "내 사주 한눈에 보기" }) }).first();
      const yearly = page.getByRole("button", { name: "신년운세", exact: true });
      const a = await banner.boundingBox(), b = await yearly.boundingBox();
      assert.ok(a && b && Math.abs(a.x-b.x) <= 1 && Math.abs(a.width-b.width) <= 1, "banner and yearly card widths/margins differ");
      const css = await banner.evaluate(el => ({ radius: getComputedStyle(el).borderTopLeftRadius, marginTop: getComputedStyle(el).marginTop }));
      assert.equal(css.radius, "20px");
      assert.equal(css.marginTop, "16px");
      await loaded(banner.locator('img[src*="saju-story-banner-v9.webp"]'));
      for (const name of ["대운 흐름", "월별 운세"]) await page.getByRole("button", { name, exact: true }).waitFor();
      const btn = page.getByRole("button", { name: "내 사주 한눈에 보기" });
      const c = await btn.boundingBox();
      assert.ok(c && c.x >= a.x-1 && c.y >= a.y-1 && c.x+c.width <= a.x+a.width+1 && c.y+c.height <= a.y+a.height+1, "CTA clipped");
      await btn.click();
      await page.waitForURL(/\/saju\/detail\/?$/);
    });
    await check(tag + "compatibility / shop / common navigation", async () => {
      for (const path of ["compatibility/", "charge/"]) {
        await open(path);
        const nav = page.locator("nav").filter({ has: page.getByRole("link", { name: "사주보기", exact: true }) }).first();
        for (const name of ["홈", "로그 프렌즈", "사주보기", "궁합보기", "로그 상점"]) await nav.getByRole("link", { name, exact: true }).waitFor();
        await page.locator(".app-frame").waitFor();
      }
    });
    await check(tag + "browser runtime / static asset HTTP errors", async () => assert.deepEqual(errors, []));
    await context.close();
  }
} finally { await browser.close(); }
assert.deepEqual(failures, [], "Browser checks failed: " + failures.join(", "));
