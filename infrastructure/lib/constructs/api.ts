import { Duration, RemovalPolicy, Stack, Tags } from 'aws-cdk-lib';
import * as apigwv2 from 'aws-cdk-lib/aws-apigatewayv2';
import { HttpLambdaIntegration } from 'aws-cdk-lib/aws-apigatewayv2-integrations';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import { NodejsFunction, type NodejsFunctionProps } from 'aws-cdk-lib/aws-lambda-nodejs';
import * as logs from 'aws-cdk-lib/aws-logs';
import * as ssm from 'aws-cdk-lib/aws-ssm';
import { Construct } from 'constructs';
import { fileURLToPath } from 'node:url';
import { PROJECT_TAG } from '../tags.js';
import type { ApiConstructProps } from './ApiConstructProps.js';

export const API_FUNCTION_NAME = `${PROJECT_TAG}-api`;
export const API_RATE_LIMIT = 20;
export const API_BURST_LIMIT = 40;
export const API_RESERVED_CONCURRENCY = 5;
export const ACCOUNT_PURGE_FUNCTION_NAME = `${PROJECT_TAG}-account-purge`;
export const ACCOUNT_PURGE_RESERVED_CONCURRENCY = 2;
export const ACCOUNT_DELETION_FUNCTION_NAME = 'account-deletion';

function functionDefaults(scope: Construct, id: string, entry: string, functionName: string): NodejsFunctionProps {
  return {
    functionName,
    entry: fileURLToPath(new URL(`../../../api/src/${entry}`, import.meta.url)),
    handler: 'handler',
    runtime: lambda.Runtime.NODEJS_24_X,
    architecture: lambda.Architecture.ARM_64,
    logGroup: new logs.LogGroup(scope, `${id}LogGroup`, {
      logGroupName: `/aws/lambda/${functionName}`,
      retention: logs.RetentionDays.ONE_MONTH,
      removalPolicy: RemovalPolicy.DESTROY,
    }),
    bundling: { minify: true, sourceMap: true },
  };
}

export class ApiConstruct extends Construct {
  readonly httpApi: apigwv2.HttpApi;
  readonly fn: NodejsFunction;
  readonly purgeFn: NodejsFunction;
  readonly domain: apigwv2.DomainName | undefined;

  constructor(scope: Construct, id: string, props: ApiConstructProps) {
    super(scope, id);
    Tags.of(this).add('component', 'api');

    const stack = Stack.of(this);

    this.fn = new NodejsFunction(this, 'Fn', {
      ...functionDefaults(this, 'Fn', 'lambda.ts', API_FUNCTION_NAME),
      memorySize: 512,
      timeout: Duration.seconds(29),
      reservedConcurrentExecutions: API_RESERVED_CONCURRENCY,
      environment: {
        TABLE_NAME: props.table.tableName,
        ACCOUNT_DELETION_FUNCTION: ACCOUNT_DELETION_FUNCTION_NAME,
        NODE_OPTIONS: '--enable-source-maps',
      },
    });
    props.table.grantReadWriteData(this.fn);
    this.fn.addToRolePolicy(
      new iam.PolicyStatement({
        actions: ['lambda:InvokeFunction'],
        resources: [`arn:${stack.partition}:lambda:${stack.region}:${stack.account}:function:${ACCOUNT_DELETION_FUNCTION_NAME}`],
      }),
    );

    this.fn.addToRolePolicy(
      new iam.PolicyStatement({
        actions: ['ssm:GetParameters'],
        resources: [
          `arn:${stack.partition}:ssm:${stack.region}:${stack.account}:parameter/${PROJECT_TAG}/google/*`,
        ],
      }),
    );

    this.purgeFn = new NodejsFunction(this, 'PurgeFn', {
      ...functionDefaults(this, 'PurgeFn', 'account/purge.ts', ACCOUNT_PURGE_FUNCTION_NAME),
      memorySize: 256,
      timeout: Duration.seconds(20),
      reservedConcurrentExecutions: ACCOUNT_PURGE_RESERVED_CONCURRENCY,
      environment: { TABLE_NAME: props.table.tableName, NODE_OPTIONS: '--enable-source-maps' },
    });
    props.table.grant(this.purgeFn, 'dynamodb:Query', 'dynamodb:GetItem', 'dynamodb:DeleteItem', 'dynamodb:BatchWriteItem');
    new ssm.StringParameter(this, 'PurgerRegistration', {
      parameterName: `/core/account-deletion/purgers/${PROJECT_TAG}`,
      stringValue: this.purgeFn.functionName,
      description: 'Photo Swiper account purge Lambda, run by the shared account-deletion Lambda',
    });

    if (props.domainName !== undefined && props.certificate !== undefined) {
      this.domain = new apigwv2.DomainName(this, 'DomainName', {
        domainName: props.domainName,
        certificate: props.certificate,
      });
    }

    this.httpApi = new apigwv2.HttpApi(this, 'HttpApi', {
      apiName: `${PROJECT_TAG}-api`,
      ...(this.domain === undefined ? {} : { defaultDomainMapping: { domainName: this.domain } }),
      defaultIntegration: new HttpLambdaIntegration('DefaultIntegration', this.fn),
    });
    const stage = this.httpApi.defaultStage?.node.defaultChild as apigwv2.CfnStage;
    stage.defaultRouteSettings = { throttlingRateLimit: API_RATE_LIMIT, throttlingBurstLimit: API_BURST_LIMIT };
  }
}
