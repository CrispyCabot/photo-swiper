import { RemovalPolicy, Tags } from 'aws-cdk-lib';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import { Construct } from 'constructs';

export const TABLE_MAX_READ_REQUEST_UNITS = 200;
export const TABLE_MAX_WRITE_REQUEST_UNITS = 100;

export class DataConstruct extends Construct {
  readonly table: dynamodb.TableV2;

  constructor(scope: Construct, id: string) {
    super(scope, id);
    Tags.of(this).add('component', 'data');

    this.table = new dynamodb.TableV2(this, 'Table', {
      tableName: 'PhotoSwiper',
      partitionKey: { name: 'PK', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'SK', type: dynamodb.AttributeType.STRING },
      billing: dynamodb.Billing.onDemand({
        maxReadRequestUnits: TABLE_MAX_READ_REQUEST_UNITS,
        maxWriteRequestUnits: TABLE_MAX_WRITE_REQUEST_UNITS,
      }),
      timeToLiveAttribute: 'ttl',
      pointInTimeRecoverySpecification: { pointInTimeRecoveryEnabled: true },
      removalPolicy: RemovalPolicy.RETAIN,
    });
  }
}
