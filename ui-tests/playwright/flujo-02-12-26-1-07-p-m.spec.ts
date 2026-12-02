import { test, expect } from '@playwright/test';

test("Flujo 02/12/26, 1:07 p.m.", async ({ page }) => {
  await page.goto("http://localhost:3000/");
  await page.locator("#root > div:nth-of-type(1) > div > div > div > div > div > div > div:nth-of-type(2) > div > button").first().click();
  await page.waitForURL(new RegExp("/recargas"));
  await page.locator("#root > div:nth-of-type(1) > div > div > div:nth-of-type(2) > div > div:nth-of-type(3) > div:nth-of-type(1) > div > div > input").first().fill("1000");
  await page.locator("#root > div:nth-of-type(1) > div > div > div:nth-of-type(2) > div > div:nth-of-type(3) > div:nth-of-type(2) > div > div > input").first().fill("0000");
  await page.locator("#root > div:nth-of-type(1) > div > div > div:nth-of-type(2) > div > div:nth-of-type(3) > div:nth-of-type(3) > div > div > input").first().fill("0104");
  await page.locator("#root > div:nth-of-type(1) > div > div > div:nth-of-type(2) > div > div:nth-of-type(3) > div:nth-of-type(4) > div > div > input").first().fill("1995");
  await page.locator("input[placeholder=\"Correo electrónico\"]").first().fill("ymanzon@gmail.com");
  await page.locator("#root > div:nth-of-type(1) > div > div > div:nth-of-type(2) > div > div:nth-of-type(4) > div:nth-of-type(2) > button").first().click();
  await page.locator("#root > div:nth-of-type(1) > div > div > div:nth-of-type(2) > div > div:nth-of-type(6) > div > div:nth-of-type(2) > div > div > div > p").first().click();
  await page.locator("#root > div:nth-of-type(1) > div > div > div:nth-of-type(2) > div > div:nth-of-type(8) > div:nth-of-type(1) > div > div > img").first().click();
  await page.locator("#root > div:nth-of-type(1) > div > div > div:nth-of-type(2) > div > div:nth-of-type(10) > div").first().click();
});
