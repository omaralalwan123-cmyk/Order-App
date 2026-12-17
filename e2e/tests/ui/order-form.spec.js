const { test, expect } = require('@playwright/test');

const STUDENT_ID = '202310507';

test.describe('Order form UI', () => {
  test('places a valid order and displays PAID confirmation', async ({ page }) => {
    await page.goto('/');

    await page.getByLabel('Customer ID').fill(STUDENT_ID);
    await page.getByLabel('Quantity').fill('2');
    await page.getByLabel('Unit price').fill('30');
    await page.getByRole('button', { name: 'Place order' }).click();

    await expect(page.getByText(/Order PAID - total 60/)).toBeVisible();
  });

  test('shows an error message for an invalid quantity', async ({ page }) => {
    await page.goto('/');

    await page.getByLabel('Customer ID').fill(STUDENT_ID);
    await page.getByLabel('Quantity').fill('0');
    await page.getByLabel('Unit price').fill('30');
    await page.getByRole('button', { name: 'Place order' }).click();

    await expect(page.getByText(/Request rejected:/)).toBeVisible();
  });
});