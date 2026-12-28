const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const output = path.resolve("users/artifacts/marketplace-updates");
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
    let state = fixture(),
      uploads = 0,
      commands = [];
    await context.route("**/api/**", async (route) => {
      const req = route.request(),
        url = new URL(req.url());
      if (
        url.pathname.startsWith("/api/files/public/") &&
        req.method() === "GET"
      )
        return route.fulfill({ contentType: "image/svg+xml", body: svg });
      if (url.pathname === "/api/files/public" && req.method() === "POST")
        return route.fulfill({
          json: {
            url:
              "http://localhost:4000/api/files/public/upload" +
              ++uploads +
              ".webp",
          },
        });
      if (url.pathname === "/api/workspace/actions") {
        const data = req.postDataJSON();
        commands.push(data);
        if (data.action === "PRODUCT_UPDATE")
          state.products = state.products.map((p) =>
            p.id === data.id ? data.data : p,
          );
        if (data.action === "PRODUCT_DELETE")
          state.products = state.products.filter((p) => p.id !== data.id);
        if (data.action === "PROFILE")
          state.sellers = state.sellers.map((s) =>
            s.id === data.id ? { ...s, ...data.data } : s,
          );
        return route.fulfill({ json: { ok: true } });
      }
      if (
        url.pathname === "/api/catalogue" ||
        url.pathname === "/api/workspace"
      )
        return route.fulfill({ json: state });
      if (url.pathname === "/api/reviews")
        return route.fulfill({
          json: { items: [], total: 0, summary: { average: 0, count: 0 } },
        });
      return route.fulfill({ json: { items: [], total: 0 } });
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.stack));
    await page.goto("http://localhost:3000");
    await page
      .locator(".rx-supplier-slider .rx-supplier-card")
      .first()
      .waitFor();
    assert.equal(
      await page.locator(".rx-supplier-slider .rx-supplier-card").count(),
      12,
    );
    await page.locator(".rx-home-products .ms-product-card").first().waitFor();
    assert.equal(
      await page.locator(".rx-home-products .ms-product-card").count(),
      12,
    );
    await page.waitForTimeout(5100);
    assert.ok(
      (await page
        .locator(".rx-supplier-slider")
        .evaluate((e) => e.scrollLeft)) > 0,
      "Slider should advance automatically",
    );
    await page
      .getByRole("button", { name: "Pause slider", exact: true })
      .click();
    await page.waitForTimeout(600);
    const position = await page
      .locator(".rx-supplier-slider")
      .evaluate((e) => e.scrollLeft);
    await page.waitForTimeout(4700);
    assert.equal(
      await page.locator(".rx-supplier-slider").evaluate((e) => e.scrollLeft),
      position,
    );
    await page.screenshot({
      path: path.join(output, "home-desktop.png"),
      fullPage: true,
    });
    await page.setViewportSize({ width: 390, height: 844 });
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      "Mobile home must not overflow",
    );
    await page.screenshot({
      path: path.join(output, "home-mobile.png"),
      fullPage: true,
    });
    await page.goto("http://localhost:3000/products/p0");
    await page
      .getByRole("button", { name: "View product image 5", exact: true })
      .click();
    assert.ok(
      (
        await page.locator(".rx-product-main-image img").getAttribute("src")
      ).endsWith("/4.webp"),
    );
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(
      "http://localhost:3000/buyer/requirements/create?product=Test",
    );
    await page
      .getByRole("heading", { name: "Sign in to Roxodeal", exact: true })
      .waitFor();
    const card = await page.locator(".ms-auth-card").boundingBox();
    assert.ok(Math.abs(card.x + card.width / 2 - 720) < 3);
    await page.screenshot({
      path: path.join(output, "signin.png"),
      fullPage: true,
    });
    // Authenticated seller flow: add images in separate batches, remove and choose cover, save, then delete.
    await context.addInitScript(() =>
      sessionStorage.setItem(
        "roxodeal-session",
        JSON.stringify({
          accessToken: "test",
          user: { id: "u0", role: "SELLER", name: "Seller 0" },
        }),
      ),
    );
    await page.goto("http://localhost:3001/seller/products/p0/edit");
    await page
      .getByText("Upload product images (up to 8)", { exact: false })
      .waitFor();
    assert.equal(await page.locator(".rx-upload-gallery img").count(), 5);
    const file = {
      name: "image.png",
      mimeType: "image/png",
      buffer: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lV0AAAAASUVORK5CYII=",
        "base64",
      ),
    };
    await page.locator("input[type=file]").setInputFiles([file]);
    await page.waitForFunction(
      () => document.querySelectorAll(".rx-upload-gallery img").length === 6,
    );
    await page
      .locator("input[type=file]")
      .setInputFiles([{ ...file, name: "second.png" }]);
    await page.waitForFunction(
      () => document.querySelectorAll(".rx-upload-gallery img").length === 7,
    );
    await page
      .getByRole("button", { name: "Make cover", exact: true })
      .last()
      .click();
    await page
      .getByRole("button", { name: "Remove", exact: true })
      .last()
      .click();
    await page
      .getByRole("button", { name: "Save changes", exact: true })
      .click();
    await page.waitForURL("**/seller/products");
    assert.equal(
      commands.find((c) => c.action === "PRODUCT_UPDATE").data.images.length,
      6,
    );
    assert.ok(
      commands
        .find((c) => c.action === "PRODUCT_UPDATE")
        .data.images[0].includes("upload2"),
    );
    await page.getByRole("link", { name: "Edit", exact: true }).first().click();
    await page.locator(".rx-upload-gallery img").first().waitFor();
    assert.equal(await page.locator(".rx-upload-gallery img").count(), 6);
    await page.goto("http://localhost:3001/seller/profile");
    await page.locator("input[type=file]").setInputFiles([file]);
    await page
      .getByText("Picture uploaded. Save your profile to publish it.", {
        exact: true,
      })
      .waitFor();
    await page
      .getByRole("button", { name: "Save profile", exact: true })
      .click();
    await page.waitForTimeout(600);
    assert.ok(
      commands.some(
        (c) =>
          c.action === "PROFILE" && c.data.profileImage.includes("upload3"),
      ),
    );
    await page.goto("http://localhost:3001/seller/products");
    page.once("dialog", (dialog) => dialog.accept());
    await page
      .getByRole("button", { name: "Delete", exact: true })
      .first()
      .click();
    await page.waitForTimeout(700);
    assert.ok(
      commands.some((c) => c.action === "PRODUCT_DELETE" && c.id === "p0"),
    );
    // Admin details and filtered CSV export.
    state = fixture();
    state.products[0].status = "Deleted";
    await context.addInitScript(() =>
      sessionStorage.setItem(
        "roxodeal-session",
        JSON.stringify({
          accessToken: "test",
          user: { id: "admin", role: "ADMIN", name: "Admin" },
        }),
      ),
    );
    await page.goto("http://localhost:3002/admin/sellers");
    await page
      .getByRole("link")
      .filter({ has: page.getByText("Supplier 0", { exact: true }) })
      .click();
    await page.waitForURL("**/admin/sellers/s0");
    await page
      .getByRole("heading", { name: "Business profile", exact: true })
      .waitFor();
    assert.equal(await page.getByText("Deleted", { exact: true }).count(), 1);
    await page.screenshot({
      path: path.join(output, "admin-seller-details.png"),
      fullPage: true,
    });
    await page
      .getByRole("link", { name: "Back to suppliers", exact: true })
      .click();
    await page.getByRole("searchbox").fill("seller0@example.com");
    const downloadPromise = page.waitForEvent("download");
    await page
      .getByRole("button", { name: "Export CSV (1)", exact: true })
      .click();
    const download = await downloadPromise;
    const csvPath = path.join(output, "sellers.csv");
    await download.saveAs(csvPath);
    const csv = fs.readFileSync(csvPath, "utf8");
    assert.ok(csv.includes("seller0@example.com"));
    assert.ok(!csv.includes("seller1@example.com"));
    assert.equal(errors.length, 0, errors.join("\n"));
    console.log(
      "Passed: 12-supplier autoplay/pause, mobile layout, 5-image public gallery, centered sign-in, image batch preservation/cover/removal/save/reopen, profile photo, seller delete, admin details/deleted status, filtered CSV.",
    );
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
