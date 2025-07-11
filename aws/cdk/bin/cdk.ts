#!/usr/bin/env node
import * as cdk from "aws-cdk-lib";
import { HelloFargateStack } from "../lib/cdk-stack";

const app = new cdk.App();

new HelloFargateStack(app, "WeatherPredictionFargateStack", {
  env: {
    region: "ap-southeast-4", 
    account: process.env.CDK_DEFAULT_ACCOUNT,
  },
});
