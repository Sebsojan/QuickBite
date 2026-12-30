# QuickBite rider service • QB-113

This version runs one Node.js API for all riders, customers and admins. A single SQLite database persists orders, approval decisions, earnings and withdrawal references. The browser never receives a login code from the API. The normal service requires access to the relevant inbox.

## Keep an existing approved test rider

If the older in-memory preview is still running and the test rider is approved, leave it open while applying this update. In a second PowerShell window at the project root, run the one-time copy command before stopping the old server.

```powershell
npm.cmd --prefix rider-api run save-rider
```

Enter the code for admin@example.test from the first window in the second window only. The command checks the old local admin session and copies the already approved rider@example.test profile, rider ID, masked ID suffix and fictional documents. For another fictional rider use `npm.cmd --prefix rider-api run save-rider -- alex@example.test`. It never replaces existing records, grants new approvals or copies old orders, balances or login sessions. Wait for the save confirmation before pressing Ctrl+C in the original window.

If the old preview already stopped, its in-memory records cannot be recovered. Register and approve once in the updated preview. Skip the copy command on later starts.

## Preview registration and manual review without Gmail

Run this command from the QuickBite repository root once the root and rider-api dependencies are installed.

```powershell
npm.cmd --prefix rider-api run preview
```

If the rider is already approved, go to http://127.0.0.1:5174/rider/login with the same email and a new code from the terminal. New riders follow these steps.

1. Open http://127.0.0.1:5174/rider/register and select **Send email code**. Use the six digits printed in the same PowerShell window for rider@example.test.
2. Use only fictional details. Enter **0000 0000 1234** for this test. Leave the field to see **XXXX XXXX 1234**. Continue through the prefilled details, choose **Use fictional test images** in Documents, review the details and submit.
3. Select **Open admin review in a new tab**. Request the separate code for admin@example.test. Go to **Riders → Applications → Alex Thomas**. Compare the details and masked ID. Confirm the checkbox, then choose **Approve rider**. You can also reject with a reason.
4. Return to the rider tab and choose **Check status**. Press Ctrl+C in PowerShell when finished. Test accounts, documents, statuses and delivery data now survive restarts. Login sessions, OTPs and live GPS availability reset. Close the test tabs.

The preview uses `$HOME\.quickbite\local-preview` outside the Git repository, separate from the normal server. Keep riders.key and riders.sqlite together. The key protects the same sensitive fields as the regular server. Some fields such as email and status remain readable in SQLite. Keep this folder private. For a backup stop the server first and copy the whole folder including any SQLite sidecar files. If the key goes missing, restore the original matching files. To start a fresh preview, move the entire folder to a private backup location while stopped. Only use fictional test data.

This loopback preview accepts only @example.test logins, prints codes to your own terminal and has no email or payout provider. Keep it private. Never use personal IDs, photos, contact details or credentials for testing. Do not deploy the preview command.

The number field checks for 12 digits in the browser. The registration request carries only the last four digits from that field. The admin compares them to a separately uploaded masked ID. There is no UIDAI lookup or Aadhaar OTP. The service cannot automatically redact an uploaded image. Use only fictional, already masked images in testing. An old pending application lacking a suffix must be rejected with an explanation so the rider can resubmit. Existing approved accounts are unchanged.

## Start the regular service in PowerShell

Use PowerShell in the QuickBite repository root. Use your existing Node 26 installation or the project's supported Node version, 22.18 or later in the 22 series, or 24.12 and newer. Install both sets of dependencies. The first command can be skipped if you already ran it for this branch.

```powershell
npm.cmd ci
npm.cmd --prefix rider-api ci
npm.cmd run type-check
npm.cmd run type-check:tests
npm.cmd test
npm.cmd --prefix rider-api test
npm.cmd run build-only
```

The automated tests run without email or payment credentials. The actual service requires a configured mail provider. Create a private settings file once.

```powershell
New-Item -ItemType Directory -Force -Path "$HOME\.quickbite" | Out-Null
if (-not (Test-Path "$HOME\.quickbite\rider.env")) {
    Copy-Item ".\rider-api\example.env" "$HOME\.quickbite\rider.env"
}
notepad.exe "$HOME\.quickbite\rider.env"
```

Enter an authorized admin mailbox under QB_ADMIN_EMAIL. Use a separate email for the rider. Use the SMTP host, port, verified sender, username and SMTP password from your mail provider. Port 587 uses STARTTLS and port 465 uses implicit TLS. Quote values that contain a # character. Do not put credentials in Git, a VITE_ variable, screenshots or chat. Leave the payout mode off initially.

Save, then start the API. Restart it when changing the settings file.

```powershell
npm.cmd --prefix rider-api start
```

In a second PowerShell window, start the frontend. Use the address printed by Vite.

```powershell
Set-Location "$HOME\Desktop\QuickBite"
npm.cmd run dev
```

The browser calls the Vite proxy at /api/dispatch. The API listens on 127.0.0.1 port 8787. Use localhost for location access. Two people running separate copies on their laptops have separate databases. To share orders everyone must use the same application URL and the same running API. Use a single HTTPS origin and a reverse proxy for a shared deployment. Do not expose Vite directly.

## Walk through one order

Use separate browser profiles for different riders. Two ordinary tabs share the same rider session. In an isolated test environment, use non-sensitive test documents. Never enter a real banking password, PIN, card number or OTP into a rider profile.

1. Go to /rider/register and verify the email. Complete account, address and vehicle details. Enter the 12-digit Aadhaar number. Upload a clear profile photo, masked Aadhaar, driving licence and vehicle RC. Insurance is optional. Use JPG, PNG or WebP, at least 128 × 128, at most 20 megapixels and 2 MB per file. The service decodes and re-encodes each image. A human reviewer must confirm identity and document content.
2. Open /admin/login. Use the admin email and its own emailed code. Go to Riders, then Applications. Compare the name, photo and final four digits to the masked ID. Check the other documents. Confirm the checkbox and approve, or reject with a reason. A rejected application can be edited and resubmitted with new documents. A rider cannot approve their own email. One admin approval is sufficient.
3. In the rider window select Check status. Allow location access and select Go online. The raised button changes to Go offline. The screen requests a GPS update every 40 seconds while visible. Availability expires after 90 seconds without an update. An accepted delivery stays assigned even after closing the browser or signing out.
4. Repeat for the second rider. Use separate emails and phone numbers. A customer cannot claim their own order using the same email.
5. In a customer profile, register at /register with a working email. Add a menu item and go to checkout. Complete the address, verify the email and place a cash-on-delivery order. Select Track order. Retain that browser's customer order history.
6. In Admin → Riders → Dispatch, confirm the restaurant is ready and enter the real pickup address, latitude and longitude. Choose Ready for pickup. This is a manual release because the existing restaurant prototype uses an independent simulation. The original admin reporting and restaurant examples do not send orders or payments to the rider service.
7. Both online riders within 3 km should see the offer. The search expands to 5 km after 30 seconds and 8 km after 60 seconds. Try accepting it in both browsers. Only one succeeds. The other rider must never receive the accepted or delivered order again. The service keeps an order locked to the same rider even if they lose their connection. There is no automatic reassignment or emergency dispatch override in this version.
8. Move through arrival at restaurant, pickup, departure and arrival at customer. The verified customer selects Get delivery code on their tracking page. Only share that six-digit code after handover and payment. Never share a sign-in code. The rider submits the delivery code once. Codes expire after five minutes and lock after five incorrect guesses. Requesting a new code replaces the old one. There is a one-minute resend delay.
9. Check History and Earnings. The rider receives the entire ₹30 delivery fee per completed order, matching the current cart fee. The rest of the order total belongs to the restaurant or platform. The earnings tabs use calendar periods in India time, Monday through Sunday for a week. Use the left arrow to see yesterday or a previous period. No generated earnings are inserted.
10. The admin confirms actual cash remittance under Riders → Dispatch. Do this only after receiving and checking the full cash amount. Once all receipts for a completed week are confirmed, its delivery fees become eligible for a single weekly withdrawal.

## Bank credits

RazorpayX is the provided adapter. It requires an activated payout account, access to the payout APIs, an allowed outbound server IP and an active bank fund account for each approved rider. There is no linked provider account in this download. The second-stage controls for live transfers are deliberately disabled.

- Start with QB_PAYOUT_MODE=test. Fill RZP_KEY_ID, RZP_KEY_SECRET and RZP_ACCOUNT_NUMBER with matching test settings. The account number is the provider's source account, not the rider's bank number. Restart the API.
- In the RazorpayX dashboard, verify the beneficiary and create the rider's bank fund account. Independently confirm ownership and the last four digits. In Admin → Riders → Applications, select the approved rider, enter the fund account ID and matching last four digits, then link it. This locks the destination. The admin should use the provider's verification process before linking. Automated matching of identity documents to bank owners is outside this version.
- In Rider → Earnings → Weekly withdrawals, review the amount and masked bank account, then confirm. Test mode never credits a real bank account. In live mode the API sends an INR NEFT payout. The rider sees the amount to be credited while processing. QuickBite displays a credit only after RazorpayX returns processed for the matching amount, account and transaction reference.
- Select Refresh payment status for a status update. There is no background webhook worker. A failed, rejected or reversed transfer requires operator review. If confirmation is lost, find the original QuickBite reference in the provider dashboard. Admin → Riders → Withdrawals → Verify existing payout retrieves and checks an existing payout ID. It cannot send funds. Never resubmit a transfer blindly. If the provider has no record, reconcile with provider support before any manual action.
- Before any real use, deploy a reviewed HTTPS environment with QB_SECURE=true, an approved live account, matching live credentials, QB_PAYOUT_MODE=live and QB_ENABLE_BANK_TRANSFERS=YES. Keep live configuration isolated. Live mode starts a separate database and key. Create fresh approved rider and beneficiary records there. Test orders never become payable in the live database.

[Bank fund accounts](https://razorpay.com/docs/api/x/fund-accounts/) · [Bank payouts](https://razorpay.com/docs/api/x/payouts/create/bank-account/) · [Payout status](https://razorpay.com/docs/api/x/payouts/fetch-with-id/)

## Deployment boundaries

The API is a single-service implementation for integration testing. The Azure pipeline runs automated tests and the frontend build. Serving only the static frontend or merging the PR will not start the API. This package does not provision Azure services, real mail accounts or bank access.

The database and its key are stored outside the repository under the service account's .quickbite directory. Identity images, rider details, delivery addresses and payout destinations are encrypted. Operational fields such as email addresses, phone numbers, pickup coordinates, session metadata and transaction history are still sensitive. Keep the directory private, protect the volume, back up the database and key securely, and define retention and deletion procedures. Avoid logging request bodies. Use managed secrets, monitored backups and centralized rate limiting before public use. Keep request body limits large enough for four documents and a photo, up to 14.1 MB per registration.

Legacy browser demo records do not migrate. The customer catalogue, local customer profiles and unrelated restaurant and reporting examples are inherited from Sprint 1. Customer tracking needs the original browser order record and email access. Harden those local components and arrange an independent security, privacy and payment review before collecting real identity documents or sending live payments.
