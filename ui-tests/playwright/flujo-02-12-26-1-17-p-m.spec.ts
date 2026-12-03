import { test, expect } from '@playwright/test';

test("Flujo 02/12/26, 1:17 p.m.", async ({ page }) => {
  await page.goto("https://checkout-qroo-dev.transporte.mrptechnology.mx");
  await page.locator("#root > div:nth-of-type(1) > div > div > div > div > div > div > div:nth-of-type(2) > div > button").first().click();
  await page.waitForURL(new RegExp("/recargas"));
  await page.locator("#root > div:nth-of-type(1) > div > div > div:nth-of-type(2) > div > div:nth-of-type(3) > div:nth-of-type(1) > div > div > input").first().fill("1000");
  await page.locator("#root > div:nth-of-type(1) > div > div > div:nth-of-type(2) > div > div:nth-of-type(3) > div:nth-of-type(2) > div > div > input").first().fill("0000");
  await page.locator("#root > div:nth-of-type(1) > div > div > div:nth-of-type(2) > div > div:nth-of-type(3) > div:nth-of-type(3) > div > div > input").first().fill("0104");
  await page.locator("#root > div:nth-of-type(1) > div > div > div:nth-of-type(2) > div > div:nth-of-type(3) > div:nth-of-type(4) > div > div > input").first().fill("1995");
  await page.locator("#root > div:nth-of-type(1) > div > div > div:nth-of-type(2) > div > div:nth-of-type(3) > div:nth-of-type(4) > div > div > input").first().press("Tab");
  await page.locator("input[placeholder=\"Correo electrónico\"]").first().fill("paving_verbally285@simplelogin.com");
  await page.locator("input[placeholder=\"Correo electrónico\"]").first().press("Tab");
  await page.locator("#root > div:nth-of-type(1) > div > div > div:nth-of-type(2) > div > div:nth-of-type(4) > div:nth-of-type(2) > button").first().click();
  await page.locator("#root > div:nth-of-type(1) > div > div > div:nth-of-type(2) > div > div:nth-of-type(7) > div > div:nth-of-type(3) > div > div > div > p").first().click();
  await page.locator("#root > div:nth-of-type(1) > div > div > div:nth-of-type(2) > div > div:nth-of-type(9) > div:nth-of-type(1) > div > div > img").first().click();
  await page.locator("#root > div:nth-of-type(1) > div > div > div:nth-of-type(2) > div > div:nth-of-type(11) > div > button").first().click();
  await page.waitForURL(new RegExp("/transporte_checkout/checkout"));
  await page.locator("#root > div:nth-of-type(1) > div > div > div:nth-of-type(4) > div > button").first().click();
  await page.locator("body > div:nth-of-type(2) > div:nth-of-type(3) > div > h2 > button").first().click();
  await page.locator("text='Sí, cancelar'").first().click();
  await page.waitForURL(new RegExp("/transporte_checkout/error"));
  await page.locator("#root > div:nth-of-type(1) > div > div > div:nth-of-type(3) > div > div:nth-of-type(2) > div > div > button").first().click();
  await page.waitForURL(new RegExp("/recargas"));
});
