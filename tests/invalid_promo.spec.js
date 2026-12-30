import { test, expect } from '@playwright/test';

const GUEST_EMAIL = 'capstone.guest@example.test';
const BASE_URL = 'http://localhost:3000';

async function addItemAndOpenCheckout(page) {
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
}

test('guest checkout rejects an invalid promo code', async ({ page }) => {
  await addItemAndOpenCheckout(page);

  await page.getByTestId('checkout-name-input').fill('Capstone Guest');
  await page.getByTestId('checkout-email-input').fill(GUEST_EMAIL);
  await page.getByTestId('checkout-address-input').fill('123 Main Street');
  await page.getByTestId('promo-input').fill('INVALID_PROMO');
  await page.getByTestId('promo-apply-btn').click();

  const rejectedMessage = page.getByTestId('promo-rejected-msg');
  await expect(rejectedMessage).toBeVisible();
  await expect(rejectedMessage).toContainText('Invalid promo code');
  await expect(page.getByTestId('checkout-submit-btn')).toBeEnabled();
});

test('guest checkout requires name, email, and address', async ({ page }) => {
  await addItemAndOpenCheckout(page);

  await page.getByTestId('checkout-submit-btn').click();

  await expect(page.getByTestId('checkout-form')).toBeVisible();

  const validation = await page.getByTestId('checkout-name-input').evaluate((input) => ({
    valueMissing: input.validity.valueMissing,
    focused: document.activeElement === input,
  }));

  expect(validation.valueMissing).toBe(true);
  expect(validation.focused).toBe(true);
});