const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const output = path.resolve("users/artifacts/review-slider");
fs.mkdirSync(output, { recursive: true });
const svg =
  '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="220"><rect width="300" height="220" fill="#dcecf5"/><text x="30" y="110" font-size="24" fill="#123e60">Wholesale product</text></svg>';
function fixture() {
  const sellers = Array.from({ length: 12 }, (_, i) => ({
    id: "s" + i,
    userId: "u" + i,
    company: "Supplier " + i,
    name: "Seller " + i,
    city: "Delhi",
    state: "Delhi",
    address: "Industrial Area",
    pincode: "110001",
    gst: "GST123",
    pan: "PAN123",
    years: 5,
    category: "Raw Textiles",
    kyc: i < 10 ? "Approved" : "Not Submitted",
    credits: 0,
    plan: "free",
    active: true,
    email: "seller" + i + "@example.com",
    phone: "+91999999999" + i,
    profileImage:
      i === 0 ? "http://localhost:4000/api/files/public/logo.webp" : null,
  }));
  const products = Array.from({ length: 12 }, (_, i) => ({
    id: "p" + i,
    sellerId: "s" + (i % 12),
    name: "Cotton fabric " + i,
    description: "Quality cotton fabric available in bulk.",
    category: "Raw Textiles",
    price: 120,
    moq: 100,
    unit: "piece",
    status: "Active",
    image: "http://localhost:4000/api/files/public/one.webp",
    images: Array.from(
      { length: i === 0 ? 5 : 1 },
      (_, j) =>
        "http://localhost:4000/api/files/public/" +
        (j === 0 ? "one" : j) +
        ".webp",
    ),
    specifications: {},
  }));
  return {
    sellers,
    products,
    plans: [{ id: "free", name: "Free", listings: 50, credits: 0, price: 0 }],
    categories: [{ id: "c1", name: "Raw Textiles" }],
    leads: [],
    claims: [],
    saved: [],
    profile: {
      name: "Test",
      company: "Test Company",
      email: "seller0@example.com",
      phone: "+919999999990",
      city: "Delhi",
      state: "Delhi",
      address: "Industrial Area",
    },
    activity: [],
    cms: {},
    notifications: [],
    payments: [],
    documents: [],
    enquiries: [],
    protections: [],
    buyers: [],
  };
}
(async () => {
  const browser = await chromium.launch({
    executablePath:
      "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    headless: true,
  });
  try {
    const context = await browser.newContext({
      viewport: { width: 1920, height: 1080 },
    });
    const state = fixture();
    let reviews = Array.from({ length: 6 }, (_, i) => ({
      id: "review-" + i,
      rating: i === 3 ? 4 : 5,
      message:
        "[Demo sample - not actual customer feedback] Clear product information and supplier catalogues make wholesale sourcing easier to explore.",
      user: { name: "Demo buyer " + (i + 1) + " (sample)" },
    }));
    await context.route("**/api/**", async (route) => {
      const url = new URL(route.request().url());
      if (url.pathname.startsWith("/api/files/public/"))
        return route.fulfill({ contentType: "image/svg+xml", body: svg });
      if (
        url.pathname === "/api/catalogue" ||
        url.pathname === "/api/workspace"
      )
        return route.fulfill({ json: state });
      return route.fulfill({ json: { items: reviews, total: reviews.length } });
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => { errors.push(error.message); console.error(error.stack); });
    await page.goto(process.env.PREVIEW_URL || "http://127.0.0.1:3010");
    const slider = page.locator(".rx-platform-review-slider");
    await slider.locator(".rx-review-card").first().waitFor();
    await slider.scrollIntoViewIfNeeded();
    await page.mouse.move(0, 0);
    assert.equal(
      await slider.locator(".rx-review-card").count(),
      6,
      "All six reviews render, not just three",
    );
    const layout = await page
      .locator(".rx-home-review-container")
      .evaluate((element) => {
        const box = element.getBoundingClientRect();
        const track = element
          .querySelector(".rx-platform-review-slider")
          .getBoundingClientRect();
        const cards = [...element.querySelectorAll(".rx-review-card")].map(
          (card) => card.getBoundingClientRect().width,
        );
        return {
          x: box.x,
          width: box.width,
          viewport: document.documentElement.clientWidth,
          trackWidth: track.width,
          cards,
        };
      });
    assert.ok(
      layout.x === 0 && Math.abs(layout.width - layout.viewport) < 2,
      "Review section spans the page width",
    );
    assert.ok(
      layout.trackWidth > 1750,
      "Track uses the expanded desktop width",
    );
    assert.ok(
      Math.abs(layout.cards[0] * 4 + 60 - layout.trackWidth) < 4,
      "Four equal review cards fit at desktop",
    );
    const before = await slider.evaluate((element) => element.scrollLeft);
    await page.waitForTimeout(2600);
    assert.notEqual(
      await slider.evaluate((element) => element.scrollLeft),
      before,
      "Reviews autoplay",
    );
    await slider.hover();
    await page.waitForTimeout(500);
    const paused = await slider.evaluate((element) => element.scrollLeft);
    await page.waitForTimeout(2300);
    assert.equal(
      await slider.evaluate((element) => element.scrollLeft),
      paused,
      "Hover pauses reviews",
    );
    await page
      .getByRole("button", { name: "Next reviews", exact: true })
      .click();
    await page.waitForTimeout(500);
    assert.notEqual(
      await slider.evaluate((element) => element.scrollLeft),
      paused,
      "Next arrow moves reviews",
    );
    await page
      .locator(".rx-home-review-container")
      .screenshot({ path: path.join(output, "desktop.png") });
    assert.equal(
      await page
        .getByRole("link", { name: "Read all reviews", exact: true })
        .getAttribute("href"),
      "/reviews",
    );
    await page.setViewportSize({ width: 390, height: 844 });
    await slider.scrollIntoViewIfNeeded();
    await slider.hover();
    await page.waitForTimeout(500);
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      "Mobile page has no horizontal overflow",
    );
    const card = await slider.locator(".rx-review-card").first().boundingBox();
    assert.ok(
      card.width < 358 && card.width > 280,
      "Mobile shows one card with next-card preview",
    );
    await page
      .locator(".rx-home-review-container")
      .screenshot({ path: path.join(output, "mobile.png") });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload();
    await slider.locator(".rx-review-card").first().waitFor();
    await page.mouse.move(0, 0);
    await page.waitForTimeout(400);
    const quiet = await slider.evaluate((element) => element.scrollLeft);
    await page.waitForTimeout(2400);
    assert.equal(
      await slider.evaluate((element) => element.scrollLeft),
      quiet,
      "Reduced motion disables autoplay",
    );
    reviews = reviews.slice(0, 1);
    await page.reload();
    await slider.locator(".rx-review-card").first().waitFor();
    assert.ok(
      await page
        .getByRole("button", { name: "Next reviews", exact: true })
        .isDisabled(),
    );
    reviews = [];
    await page.reload();
    await page
      .getByText("No platform reviews yet.", { exact: false })
      .waitFor();
    assert.equal(await slider.count(), 0);
    assert.equal(
      await page
        .getByRole("button", { name: "Next reviews", exact: true })
        .count(),
      0,
    );
    assert.equal(errors.length, 0, errors.join("\n"));
    console.log(
      "Passed: full-width review section, six review cards, four desktop columns, 2-second autoplay, hover pause, arrows, read-all link, mobile sizing/overflow, reduced motion, and single/empty states.",
    );
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
