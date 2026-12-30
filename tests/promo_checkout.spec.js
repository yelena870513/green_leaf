import { test, expect } from '@playwright/test';

const GUEST_EMAIL = 'capstone.guest@example.test';
const BASE_URL = 'http://localhost:3000';

async function openCheckout(page) {
  await page.goto(`${BASE_URL}/`);
  await page.getByTestId('add-to-cart-btn-p-apples').click();
  await page.getByTestId('nav-cart').click();
  await page.getByTestId('proceed-to-checkout-btn').click();
  await expect(page.getByTestId('checkout-section')).toBeVisible();
}

test('valid promo code applies a discount to the checkout total', async ({ page }) => {
  await openCheckout(page);

  await page.getByTestId('promo-input').fill('SAVE10');
  await page.getByTestId('promo-apply-btn').click();

  await expect(page.getByTestId('promo-applied-msg')).toContainText('Promo SAVE10 applied — 10% off');
  await expect(page.getByTestId('checkout-discount')).toHaveText('-$0.50');
  await expect(page.getByTestId('checkout-total')).toHaveText('$4.49');
});

test('guest can complete checkout with a valid promo code', async ({ page }) => {
  await openCheckout(page);

  await page.getByTestId('checkout-name-input').fill('Promo Guest');
  await page.getByTestId('checkout-email-input').fill(GUEST_EMAIL);
  await page.getByTestId('checkout-address-input').fill('456 Harvest Avenue');
  await page.getByTestId('promo-input').fill('FRESH5');
  await page.getByTestId('promo-apply-btn').click();
  await expect(page.getByTestId('promo-applied-msg')).toContainText('5% off');

  await page.getByTestId('checkout-submit-btn').click();

  await expect(page).toHaveURL(`${BASE_URL}/success`);
  await expect(page.getByTestId('success-order-id')).toBeVisible();
  await expect(page.getByTestId('success-order-id')).toHaveText(/\S+/);
});
