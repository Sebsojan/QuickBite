# QuickBite • Proposed local API v1

While running the Functions host, use `http://127.0.0.1:7071/api/v1`. All requests except health use the local-only `X-Demo-Actor` selector. Anyone with access to the demo can select any sample role. Use fake data on your own machine. The header provides no authentication. In Azure, identity must come from validated tokens.

| Role | Demo selector | Purpose |
| --- | --- | --- |
| Customer | `customer-001` or `customer-002` | Place and view own orders |
| Restaurant | `restaurant-001` | Spice Garden, the only seeded restaurant |
| Restaurant | `restaurant-002` | Check that another kitchen cannot see that order |
| Rider | `RIDER001` or `RIDER002` | Test availability and competing delivery claims |

Use `Content-Type: application/json` on POST, PATCH and PUT. Replace `{id}` with the ID returned by checkout.

| Method and path | Role | Body or response |
| --- | --- | --- |
| GET /health | Anyone locally | Process health |
| POST /orders | Customer | Supply an Idempotency-Key and the JSON below. Returns the order and HTTP 201. |
| GET /orders | Customer | Own history, latest first |
| GET /orders/{id} | Customer | Current status of one order |
| GET /restaurant/orders | Restaurant | Orders for this restaurant, latest first |
| PATCH /restaurant/orders/{id} | Restaurant | `{"action":"accept"}`, then `prepare`, then `ready`. Use `reject` only while Placed. |
| PUT /rider/availability | Rider | `{"isOnline":true}` or `{"isOnline":false}` |
| GET /rider/deliveries | Rider | `isOnline`, `available` offers and `active` order |
| PATCH /rider/deliveries/{id} | Rider | `{"status":"accepted"}`, then `picked-up`, `on-the-way` and `delivered` |

## First handoff with curl

Run these in one WSL terminal while the Functions host is running. Use the same key only for retries of one checkout.

```bash
base=http://127.0.0.1:7071/api/v1
key="checkout-$(date +%s)"
curl -fsS "$base/orders" \
  -H 'Content-Type: application/json' \
  -H 'X-Demo-Actor: customer-001' \
  -H "Idempotency-Key: $key" \
  -d '{"restaurantId":"restaurant-001","items":[{"menuItemId":"item-001","quantity":2}]}'
echo
curl -fsS "$base/restaurant/orders" -H 'X-Demo-Actor: restaurant-001'
echo
```

The same order ID and ₹390 total should appear in both responses. For the remaining actions run `npm run smoke` to create and finish a separate order, or use the routes above with the ID you just created.

## Agreement for the first demo

- The seeded kitchen accepts item-001 (Chicken Biriyani ₹180), item-002 (Paneer Butter Masala ₹160) and item-003 (Porotta ₹15). Each distinct item can have 1–20 units. The server calculates prices and adds ₹30 delivery.
- The browser sends `menuItemId` from `cartItem.menuItem.id`. The API returns line items with `menuItemId`, `name`, `quantity` and `unitPrice`. Map these to the Vue view model before rendering. This small contract omits the address and payment fields. Agree on them before wiring real checkout.
- Checkout accepts a 1–80 character key containing letters, numbers, hyphens or underscores. A retry with the same customer, key and ordered item list returns the current order and HTTP 200. Changing the cart with the same key returns 409. Restarting the host clears the retry history.
- Restaurant acceptance sets **Confirmed**. Preparing food sets **Preparing**. Marking it ready sets **Ready for pickup**. A rider accepting the offer keeps that customer status until pickup. Pickup and transit set **Out for Delivery**. Completion sets **Delivered**. Restaurant rejection ends the flow.
- Invalid bodies return 400. Missing or unknown actors return 401. Wrong roles return 403. Missing orders or orders owned by another customer or restaurant return 404. Invalid state transitions or duplicate claims return 409. Unsupported request types return 415. Errors use `{"error":"message"}`.
- Demo actions use one in-memory process. Production needs durable order history, role checks, approved riders, atomic claims, retries and compensation. No readiness or delivery guarantee extends across process restarts.
