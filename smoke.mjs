import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 930 },
  });
  page.setDefaultTimeout(6000);
  page.on("pageerror", (e) => console.error(e));
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  const fill = (name, value) => page.locator("[name=" + name + "]").fill(value);
  await page.goto("http://localhost:4173");
  await page.getByText("Recent sales").waitFor();
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await click("Switch to live store");
  await page.getByText("No stock alerts").waitFor();
  await click("Suppliers");
  await fill("name", "Sample Supply");
  await click("Add supplier");
  await page.getByText("Sample Supply").waitFor();
  await click("Inventory");
  await fill("name", "Demo feed");
  await fill("price", "52.25");
  await fill("min", "3");
  await click("Add product");
  await page.getByText("Demo feed").waitFor();
  await click("Purchases");
  await fill("batch", "ABC");
  await fill("expiry", "2099-01-01");
  await fill("qty", "10");
  await fill("cost", "30");
  await click("Save purchase");
  await page.getByText("PKR 300").waitFor();
  await click("New sale");
  await fill("qty", "3");
  await click("Add to bill");
  await click("Complete sale");
  await page.getByRole("dialog").getByText("Total PKR 156.75").waitFor();
  assert((await page.pdf()).length > 1000);
  await click("Close");
  await page.context().setOffline(true);
  await page.setViewportSize({ width: 375, height: 800 });
  await page.reload();
  await page.getByText("INV-1001").waitFor();
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await click("Menu");
  await click("Inventory");
  await page.getByRole("cell", { name: "7", exact: true }).first().waitFor();
  console.log("Purchase, checkout, PDF, mobile and offline persistence passed");
} finally {
  await browser.close();
}
