const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const output = path.resolve("users/artifacts/home-sliders");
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
      viewport: { width: 1440, height: 1000 },
    });
    let state = fixture();
    const prices = [
      1499, 1500, 1501, 0, 499, 899, 1000, 1200, 1400, 1450, 1299, 999,
    ];
    state.products.forEach((product, i) => {
      product.price = prices[i];
      if (i < 4) product.sellerId = "s0";
    });
    state.products.push({
      ...state.products[0],
      id: "inactive",
      name: "Inactive bargain",
      status: "Inactive",
      price: 100,
    });
    state.sellers[0].company = "Aligarh Hardware & Industrial Supplies";
    await context.route("**/api/**", async (route) => {
      const url = new URL(route.request().url());
      if (url.pathname.startsWith("/api/files/public/"))
        return route.fulfill({ contentType: "image/svg+xml", body: svg });
      if (
        url.pathname === "/api/catalogue" ||
        url.pathname === "/api/workspace"
      )
        return route.fulfill({ json: state });
      return route.fulfill({
        json: { items: [], total: 0, summary: { average: 0, count: 0 } },
      });
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(process.env.PREVIEW_URL || "http://127.0.0.1:3014");
    const sellerTrack = page.locator(".rx-supplier-slider");
    const dealsTrack = page.locator(".rx-deals-slider");
    await sellerTrack.locator(".rx-supplier-card").first().waitFor();
    await dealsTrack.locator(".ms-product-card").first().waitFor();
    assert.equal(await sellerTrack.locator(".rx-supplier-card").count(), 12);
    assert.equal(await dealsTrack.locator(".ms-product-card").count(), 10);
    assert.equal(
      await page
        .getByRole("button", { name: /Pause slider|Play slider/ })
        .count(),
      0,
    );
    assert.equal(
      await page
        .getByRole("link", { name: "View all sellers", exact: true })
        .getAttribute("href"),
      "/suppliers",
    );
    assert.equal(
      await dealsTrack
        .getByRole("heading", { name: "Cotton fabric 1", exact: true })
        .count(),
      0,
      "1500 is excluded",
    );
    assert.equal(
      await dealsTrack
        .getByRole("heading", { name: "Cotton fabric 2", exact: true })
        .count(),
      0,
      "1501 is excluded",
    );
    assert.equal(
      await dealsTrack
        .getByRole("heading", { name: "Cotton fabric 0", exact: true })
        .count(),
      1,
      "1499 is included",
    );
    assert.equal(
      await dealsTrack
        .getByRole("heading", { name: "Inactive bargain", exact: true })
        .count(),
      0,
    );
    const sellerLayout = await sellerTrack.evaluate((element) => {
      const card = element.querySelector(".rx-supplier-card");
      const cover = card
        .querySelector(".rx-supplier-cover")
        .getBoundingClientRect();
      const details = card
        .querySelector(".rx-supplier-details")
        .getBoundingClientRect();
      return {
        imageBottom: cover.bottom,
        detailsTop: details.top,
        width: card.getBoundingClientRect().width,
        scrollbar: getComputedStyle(element).scrollbarWidth,
        webkitScrollbar: getComputedStyle(element, "::-webkit-scrollbar")
          .display,
      };
    });
    assert.ok(
      sellerLayout.imageBottom <= sellerLayout.detailsTop + 1,
      "Catalogue image is above seller details",
    );
    assert.equal(
      sellerLayout.scrollbar,
      "none",
      "Native seller scrollbar is hidden",
    );
    assert.equal(sellerLayout.webkitScrollbar, "none");
    const boxes = await page
      .locator(".rx-home-products .ms-product-card")
      .evaluateAll((cards) =>
        cards.map((card) => {
          const box = card.getBoundingClientRect();
          return { x: box.x, y: box.y, width: box.width };
        }),
      );
    assert.ok(
      boxes.slice(0, 5).every((box) => box.y === boxes[0].y),
      "Five product cards fit in the first row",
    );
    assert.ok(boxes[5].y > boxes[0].y, "Sixth product starts the next row");
    assert.ok(
      Math.abs(sellerLayout.width - boxes[0].width) < 2,
      "Seller cards match the product card width",
    );
    await page.waitForTimeout(2600);
    assert.ok(
      (await sellerTrack.evaluate((element) => element.scrollLeft)) > 0,
      "Seller advances within 2.6 seconds",
    );
    assert.ok(
      (await dealsTrack.evaluate((element) => element.scrollLeft)) > 0,
      "Deals advance within 2.6 seconds",
    );
    await sellerTrack.hover();
    await page.waitForTimeout(500);
    const paused = await sellerTrack.evaluate((element) => element.scrollLeft);
    await page.waitForTimeout(2300);
    assert.equal(
      await sellerTrack.evaluate((element) => element.scrollLeft),
      paused,
      "Hover pauses seller slider",
    );
    await page
      .getByRole("button", { name: "Next suppliers", exact: true })
      .click();
    await page.waitForTimeout(500);
    assert.notEqual(
      await sellerTrack.evaluate((element) => element.scrollLeft),
      paused,
    );
    assert.equal(
      await page
        .getByRole("button", { name: "Next suppliers", exact: true })
        .innerText(),
      "",
      "Arrow control has no text label",
    );
    await page.screenshot({
      path: path.join(output, "desktop.png"),
      fullPage: true,
    });
    await sellerTrack.hover();
    await sellerTrack.evaluate((element) =>
      element.scrollTo({ left: 0, behavior: "instant" }),
    );
    await page
      .locator(".rx-featured-slider")
      .screenshot({ path: path.join(output, "seller-vertical-desktop.png") });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(400);
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      "Mobile has no horizontal page overflow",
    );
    const mobileLayout = await sellerTrack.evaluate((element) => {
      const card = element.querySelector(".rx-supplier-card");
      const cover = card
        .querySelector(".rx-supplier-cover")
        .getBoundingClientRect();
      const details = card
        .querySelector(".rx-supplier-details")
        .getBoundingClientRect();
      return {
        width: card.getBoundingClientRect().width,
        trackWidth: element.clientWidth,
        imageBottom: cover.bottom,
        detailsTop: details.top,
      };
    });
    assert.ok(
      Math.abs(mobileLayout.width * 2 + 12 - mobileLayout.trackWidth) < 3,
      "Two vertical seller cards fit on mobile",
    );
    assert.ok(mobileLayout.imageBottom <= mobileLayout.detailsTop + 1);
    await sellerTrack.evaluate((element) =>
      element.scrollTo({ left: 0, behavior: "instant" }),
    );
    await page
      .locator(".rx-featured-slider")
      .screenshot({ path: path.join(output, "seller-vertical-mobile.png") });
    await page.screenshot({
      path: path.join(output, "mobile.png"),
      fullPage: true,
    });
    await page.setViewportSize({ width: 1920, height: 1080 });
    const columns = await page
      .locator(".rx-home-products .ms-product-grid")
      .evaluate(
        (element) =>
          getComputedStyle(element).gridTemplateColumns.split(" ").length,
      );
    assert.equal(columns, 5, "Large desktop also has five columns");
    await page.screenshot({
      path: path.join(output, "desktop-wide.png"),
      fullPage: true,
    });
    const reduced = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
      reducedMotion: "reduce",
    });
    await reduced.route("**/api/**", async (route) => {
      const url = new URL(route.request().url());
      if (url.pathname.startsWith("/api/files/public/"))
        return route.fulfill({ contentType: "image/svg+xml", body: svg });
      return route.fulfill({
        json:
          url.pathname === "/api/catalogue" ? state : { items: [], total: 0 },
      });
    });
    const quiet = await reduced.newPage();
    await quiet.goto(process.env.PREVIEW_URL || "http://127.0.0.1:3014");
    await quiet
      .locator(".rx-supplier-slider .rx-supplier-card")
      .first()
      .waitFor();
    await quiet.waitForTimeout(400);
    const quietPosition = await quiet
      .locator(".rx-supplier-slider")
      .evaluate((element) => element.scrollLeft);
    await quiet.waitForTimeout(2400);
    assert.equal(
      await quiet
        .locator(".rx-supplier-slider")
        .evaluate((element) => element.scrollLeft),
      quietPosition,
    );
    await reduced.close();
    state.products = [];
    await page.reload();
    await page.getByText("New deals below", { exact: false }).waitFor();
    assert.equal(await page.locator(".rx-deals-slider").count(), 0);
    assert.equal(errors.length, 0, errors.join("\n"));
    console.log(
      "Passed: vertical supplier cards matching product widths, hidden seller scrollbar, five desktop product columns, strict under-1500 active deals, 2-second autoplay for both sliders, hover pause, arrow controls, mobile overflow, reduced motion, and empty deals.",
    );
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
