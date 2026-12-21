import * as pulumi from "@pulumi/pulumi";

// QuickBite Azure infrastructure foundation.
// Azure resources will be defined in future sprints.

export const projectName = pulumi.getProject();
export const environment = pulumi.getStack();
export const cloudProvider = "Azure";