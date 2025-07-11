import * as cdk from "aws-cdk-lib";
import { Construct } from "constructs";

import * as ec2 from "aws-cdk-lib/aws-ec2";
import * as ecr from "aws-cdk-lib/aws-ecr";
import * as ecs from "aws-cdk-lib/aws-ecs";
import * as iam from "aws-cdk-lib/aws-iam";
import * as elbv2 from "aws-cdk-lib/aws-elasticloadbalancingv2";

export class HelloFargateStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // VPC
    const vpc = new ec2.Vpc(this, "MyVpc", { maxAzs: 2 });

    // ECS Cluster
    const cluster = new ecs.Cluster(this, "Cluster", { vpc });

    // Secret ARN for ML container access
    const secretArn = this.node.tryGetContext("weatherSecretArn");
    if (!secretArn || typeof secretArn !== "string" || secretArn.length === 0) {
      throw new Error(
        "weatherSecretArn context variable is missing or invalid. Please provide it via cdk context."
      );
    }

    //ww
    const websiteRepo = ecr.Repository.fromRepositoryArn(
      this,
      "WeatherRepo",
      "arn:aws:ecr:ap-southeast-4:730335304134:repository/weather-website"
    );

    const websiteTaskDef = new ecs.FargateTaskDefinition(
      this,
      "WebsiteTaskDef",
      {
        memoryLimitMiB: 512,
        cpu: 256,
      }
    );

    websiteTaskDef.addContainer("WebsiteContainer", {
      image: ecs.ContainerImage.fromEcrRepository(websiteRepo, "latest"),
      logging: ecs.LogDrivers.awsLogs({ streamPrefix: "WebsiteContainer" }),
      portMappings: [{ containerPort: 3000 }],
    });

    const websiteService = new ecs.FargateService(this, "WebsiteService", {
      cluster,
      taskDefinition: websiteTaskDef,
      assignPublicIp: true,
      desiredCount: 1,
    });

    
   //ml
    
    const mlRepo = ecr.Repository.fromRepositoryArn(
      this,
      "MLRepo",
      "arn:aws:ecr:ap-southeast-4:730335304134:repository/machine-learning"
    );

    const mlTaskDef = new ecs.FargateTaskDefinition(this, "MLTaskDef", {
      memoryLimitMiB: 512,
      cpu: 256,
    });

     mlTaskDef.addContainer("MLContainer", {
      image: ecs.ContainerImage.fromEcrRepository(mlRepo, "latest"),
      logging: ecs.LogDrivers.awsLogs({ streamPrefix: "MLContainer" }),
      portMappings: [{ containerPort: 5000 }],
      environment: {
        WEATHER_API_KEY: "TBD", // You might want to pull this from Secrets Manager or SSM
      },
    });

    mlTaskDef.taskRole.addToPrincipalPolicy(
      new iam.PolicyStatement({
        actions: ["secretsmanager:GetSecretValue"],
        resources: [secretArn],
      })
    );

    const mlService = new ecs.FargateService(this, "MLService", {
      cluster,
      taskDefinition: mlTaskDef,
      assignPublicIp: true,
      desiredCount: 1,
    });

   //alb
    const lb = new elbv2.ApplicationLoadBalancer(this, "AppLB", {
      vpc,
      internetFacing: true,
      loadBalancerName: "WeatherALB",
      vpcSubnets: { subnetType: ec2.SubnetType.PUBLIC },
      securityGroup: new ec2.SecurityGroup(this, "ALBSecurityGroup", {
        vpc,
        description: "Allow HTTP traffic",
        allowAllOutbound: true,
      }),
    });

    // lb.connections.allowFromAnyIpv4(ec2.Port.tcp(80), "Allow HTTP traffic");


    const listener = lb.addListener("Listener", {
      port: 80,

      // 'open: true' is the default, you can leave it out if you want. Set it
      // to 'false' and use `listener.connections` if you want to be selective
      // about who can access the load balancer.
      open: true,
    });

    const applicationListenerRule = new elbv2.ApplicationListenerRule(
      this,
      "MyApplicationListenerRule",
      {
        listener: listener,
        priority: 123,

        // the properties below are optional
        action: elbv2.ListenerAction.forward,
        conditions: [listenerCondition],
        targetGroups: [applicationTargetGroup],
      }
    );  }
}

const app = new cdk.App();
new HelloFargateStack(app, "WeatherPredictionFargateStack");
app.synth();
