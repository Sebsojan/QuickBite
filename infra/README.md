# QuickBite Infrastructure

Infrastructure as Code foundation for QuickBite using Pulumi, TypeScript and Azure Native.

## Prerequisites

- Node.js and npm
- Pulumi CLI

## Local Development Setup

From the `infra` directory, run:

```powershell
npm.cmd ci
pulumi login --local
pulumi stack init dev
```

If the development stack already exists locally, use:

```powershell
pulumi stack select dev
```

Store the stack passphrase securely.

## Validation

```powershell
npx.cmd tsc --noEmit
pulumi preview --diff
```

## Sprint 1 Scope

- Pulumi project initialization.
- Azure Native SDK installation.
- Local development stack.
- Infrastructure configuration validation.

No Azure resources are deployed during this phase.

## Planned Infrastructure

- Azure Functions
- Azure Durable Functions
- Azure Cosmos DB
- Azure Blob Storage
- Azure Storage Queue

## Security

Keep local state, credentials, passphrases and secret configuration outside version control. A shared state backend will be agreed upon before team deployments.

Do not run `pulumi up` until the infrastructure configuration and deployment have been reviewed.