# QuickBite • Sprint 2 backend starter

**First milestone** — Place one order, show it once in the right restaurant's queue, accept it, and track the same ID through delivery. This starter exercises the API handlers locally. It leaves the Vue app and Pulumi project untouched.

## 1. Run the first check

Use a new feature branch based on `develop`. Copy just this `functions/` directory to the repository root, beside `src/` and `infra/`. If a teammate has already added a Functions project, compare the two before copying. Node 22.18+ within 22.x or Node 24.12+ within 24.x and npm are required. The existing frontend pipeline uses Node 22.24.0.

From the repository root, run these commands in Ubuntu or WSL.

```bash
cd functions
node --version
npm ci
npm test
npm run demo
```

Expect 16 tests to pass and the last line to say **PASS | Customer history shows Delivered**. The demo creates two Chicken Biriyanis at ₹180 each plus ₹30 delivery. It retries checkout with the same key, checks the restaurant saw only one order and walks a rider through the delivery. This step runs the handlers in memory without an Azure subscription, Core Tools or a running server.

## 2. Run the HTTP API in WSL

Install [Azure Functions Core Tools v4](https://learn.microsoft.com/azure/azure-functions/functions-run-local) and [Azurite](https://learn.microsoft.com/azure/storage/common/storage-use-azurite) in the same WSL distribution as Node. If you already have them, skip the installation. The npm installation below uses your Node user's global tools directory.

```bash
npm install --global azure-functions-core-tools@4 azurite
func --version
azurite --version
```

In terminal 1, start the local Azure Storage emulator. Leave it running.

```bash
mkdir -p "$HOME/.quickbite-azurite"
azurite --silent --location "$HOME/.quickbite-azurite"
```

In terminal 2, from the repository's `functions/` folder, start the Functions host.

```bash
cp -n local.settings.example.json local.settings.json
npm start
```

Wait for nine routes to appear. In terminal 3, also in `functions/`, check the local host.

```bash
curl -fsS http://127.0.0.1:7071/api/v1/health
npm run smoke
```

You should see `{"service":"quickbite","status":"ok"}` and the same PASS line. The health endpoint only checks that the process can respond. To check the actual handoff use the smoke test. Stop both services with Ctrl+C when finished.

- If the host only lists health, check that the local settings file exists, that `QB_LOCAL_DEMO` is `true` and that Core Tools is running in Development. Restart it from this folder.
- If the host reports a storage error, check the Azurite terminal and the example storage setting.
- If a previous manual test left RIDER001 busy, finish that job or restart the host to clear the local data.

## 3. Open a small pull request

Run the following from the repository root. Check the staged files carefully. Do not commit dependencies, compiled files or local settings.

```bash
git status -sb
git add -- functions
git diff --cached --stat
git diff --cached --check
```

Suggested PR title — **QB-113 • Add local Azure Functions starter and order handoff tests**. Use your team's confirmed ticket number if it differs. Target `develop` and attach your test results. Do not use the old PR #10 router snapshot to replace the current router.

## 4. Divide the next integration work

These IDs and ownership follow the planning draft. Confirm the names and schema with the team before treating them as a shared API contract.

| Proposed owner | Next change | Evidence |
| --- | --- | --- |
| Sebastian · QB-113 | Wire the existing Pinia rider store to availability, requests and delivery actions. Use Abin's rider approval state to restrict access. | Only an approved, online rider can accept a job. The customer sees the resulting status. |
| Athul · QB-111 | Connect checkout, history and tracking to the API. Preserve a checkout key for retries. Map UI items to IDs and quantities. | Checkout creates one order and the same ID appears in history. |
| Naseem · QB-112 | Connect incoming orders and kitchen changes, supply the real menu and extend CI. | The correct restaurant sees and accepts the order. A rejected order never appears for riders. |
| Abin · QB-114 | Agree on Cosmos DB containers, partition keys and conditional writes. Provision dev infrastructure with Pulumi and connect admin approvals. | An order survives a restart and concurrent claims produce one winner across workers. |

For CI, add a separate step with `workingDirectory: functions` and run `npm ci` then `npm test`. Keep the existing frontend checks running from the repository root.

## Scope and cost

One local Functions host loads independent domain folders. The in-memory store exists for the first integration test. Azurite supplies local host storage only. Restarting the worker clears all demo orders. This demo uses fictional actors, a small sample menu and one process. It does not handle real addresses, payments, credentials or personal data.

Running locally creates no billable Azure resources. Do not expose the demo server publicly or enable demo identities in Azure. Before cloud use, replace the demo routes with authenticated functions behind API Management, validate Entra identities and roles, and connect Cosmos DB with managed identity. Move lifecycle coordination to Durable Functions with a restaurant timeout, compensation and reliable rider assignment. The final project also requires eventing, notifications and live tracking. These are separate deliverables.

See [API.md](API.md) for the requests and state changes.
