import { test, expect } from '@playwright/test';

const GUEST_EMAIL = 'capstone.guest@example.test';
const BASE_URL = 'http://localhost:3000';

test('guest checkout happy path without expired promo', async ({ page }) => {
  await page.goto(`${BASE_URL}/`);

  const addToCart = page
    .getByRole('button', { name: 'Add to Cart', exact: true })
    .first();

  await expect(addToCart).toBeVisible({ timeout: 15_000 });
  await addToCart.click();

  await page.getByTestId('nav-cart').click();
  await page
    .getByRole('button', { name: 'Proceed to Checkout', exact: true })
    .click();

  await page.getByTestId('checkout-name-input').fill('Capstone Guest');
  await page.getByTestId('checkout-email-input').fill(GUEST_EMAIL);
  await page.getByTestId('checkout-address-input').fill('123 Main Street');
  await page.getByTestId('checkout-submit-btn').click();

  const orderId = page.getByTestId('success-order-id');
  await expect(orderId).toBeVisible();
  await expect(orderId).toHaveText(/\S/);
});