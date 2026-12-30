import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:3000';

test('empty cart provides a link back to the catalog', async ({ page }) => {
  await page.goto(`${BASE_URL}/cart`);

  await expect(page.getByTestId('cart-empty')).toBeVisible();
  await expect(page.getByText('Your cart is empty')).toBeVisible();

  await page.getByTestId('cart-empty-cta').click();
  await expect(page).toHaveURL(`${BASE_URL}/`);
  await expect(page.getByTestId('catalog-section')).toBeVisible();
});

test('guest can update quantity and remove an item from the cart', async ({ page }) => {
  await page.goto(`${BASE_URL}/`);

  await page.getByTestId('add-to-cart-btn-p-apples').click();
  await expect(page.getByTestId('nav-cart-count')).toHaveText('1');

  await page.getByTestId('nav-cart').click();
  await expect(page.getByTestId('cart-line-p-apples')).toBeVisible();

  await page.getByTestId('cart-qty-p-apples').fill('3');
  await expect(page.getByTestId('cart-subtotal')).toHaveText('$14.97');

  await page.getByTestId('cart-remove-p-apples').click();
  await expect(page.getByTestId('cart-empty')).toBeVisible();
  await expect(page.getByTestId('nav-cart-count')).toHaveText('0');
});
