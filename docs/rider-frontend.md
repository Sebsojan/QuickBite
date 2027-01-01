# QuickBite rider frontend

This branch contains Vue screens and an optional, in-memory preview. It needs only the root frontend dependencies. The standalone rider server, its database, its build steps and its development proxy have been removed.

## Review locally

Run `npm ci` from the repository root, then `npm run dev:rider`. Open [Rider login](http://127.0.0.1:5175/rider/login). Use only fictional details. Keep the same browser tab open throughout a test. Refreshing discards the rider session, applications, documents and orders.

- **Delivery and earnings** — Use the prefilled `rider@example.test`. Select **Show preview code**, enter **123456** and select **Verify email**. Go online, accept the sample order and follow the delivery steps. Use the same sample code at handover. The order total is ₹390 and the rider earns ₹65. Check Daily, Weekly and Monthly under Earnings. Payouts shows a separate ₹500 example. Nothing is transferred.
- **Registration and approval** — Log out, select **Register** and keep `applicant@example.test`. Use the same preview code. Enter the fictional number `0000 0000 1234`, keep the prefilled details and select **Use fictional test images** at Documents. Complete the review and submit. Follow **Open admin review** in the same tab. Use the existing Sprint 1 admin test login, select **Riders**, inspect the application, confirm the comparison and approve. Select **Return to rider** to view the dashboard.
- **Default mode** — Stop Vite and run `npm run dev`. Rider login and registration show that sign-in is paused. The production build has the same behavior. There is no sample login, approval queue or fallback to local authentication in production.

## Shared backend integration

The preview is limited to development mode on loopback. It sends no email, GPS data, documents, money or requests to a rider API. It cannot enforce cross-device order ownership. The Sprint 1 customer flow and normal admin login remain independent of the rider preview.

Use `src/services/riderClient.ts` as the starting point for the shared Azure Functions client once the team agrees on the API and identity contract. Replace preview-only UI gates with real service availability and add admin and wallet operations. Enforce roles, approvals, order ownership, delivery verification and payouts on the server. Do not treat preview identities or the browser state as authorization.

## Frontend checks

Run `npm run type-check`, `npm run type-check:tests`, `npm test` and `npm run build-only`. These checks cover the frontend. Shared service integration needs separate testing.
