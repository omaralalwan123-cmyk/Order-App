const { test, expect } = require('@playwright/test');

const BASE_URL = 'http://localhost:8080';
const CUSTOMER_ID = '202310507';

test.describe('Orders API', () => {
  test('creates a valid order and returns 201 with id, status, and total', async ({ request }) => {
    const response = await request.post(`${BASE_URL}/api/orders`, {
      data: { customerId: CUSTOMER_ID, quantity: 2, unitPrice: 30 },
    });

    expect(response.status()).toBe(201);
    const body = await response.json();
    expect(body.id).toBeTruthy();
    expect(body.status).toBe('PAID');
    expect(body.total).toBe(60);
    expect(body.customerId).toBe(CUSTOMER_ID);
  });

  test('applies discount only when subtotal is greater than 100', async ({ request }) => {
    const atBoundary = await request.post(`${BASE_URL}/api/orders`, {
      data: { customerId: CUSTOMER_ID, quantity: 2, unitPrice: 50 },
    });
    expect(atBoundary.status()).toBe(201);
    expect((await atBoundary.json()).total).toBe(100);

    const aboveBoundary = await request.post(`${BASE_URL}/api/orders`, {
      data: { customerId: CUSTOMER_ID, quantity: 1, unitPrice: 101 },
    });
    expect(aboveBoundary.status()).toBe(201);
    expect((await aboveBoundary.json()).total).toBeCloseTo(90.9, 2);
  });

  test('rejects an empty customerId with 400', async ({ request }) => {
    const response = await request.post(`${BASE_URL}/api/orders`, {
      data: { customerId: '   ', quantity: 2, unitPrice: 15 },
    });

    expect(response.status()).toBe(400);
  });

  test('rejects quantity of zero with 400', async ({ request }) => {
    const response = await request.post(`${BASE_URL}/api/orders`, {
      data: { customerId: CUSTOMER_ID, quantity: 0, unitPrice: 15 },
    });

    expect(response.status()).toBe(400);
  });

  test('returns 404 for an unknown order id', async ({ request }) => {
    const response = await request.get(`${BASE_URL}/api/orders/non-existent-id`);
    expect(response.status()).toBe(404);
  });

  test('reads back a created order via GET /api/orders/{id}', async ({ request }) => {
    const createRes = await request.post(`${BASE_URL}/api/orders`, {
      data: { customerId: CUSTOMER_ID, quantity: 3, unitPrice: 20 },
    });
    expect(createRes.status()).toBe(201);
    const created = await createRes.json();

    const getRes = await request.get(`${BASE_URL}/api/orders/${created.id}`);
    expect(getRes.status()).toBe(200);
    const fetched = await getRes.json();
    expect(fetched.id).toBe(created.id);
    expect(fetched.total).toBe(60);
    expect(fetched.status).toBe('PAID');
  });
});