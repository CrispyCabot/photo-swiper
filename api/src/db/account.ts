import { userPk } from '@ps/shared';
import { batchWrite, queryAll } from './query.js';

/** Settings, stats and every source's progress. */
export async function deleteUserRecords(sub: string): Promise<number> {
  const keys = await queryAll({
    KeyConditionExpression: 'PK = :pk',
    ExpressionAttributeValues: { ':pk': userPk(sub) },
    ProjectionExpression: 'PK, SK',
  });
  await batchWrite(keys.map((k) => ({ DeleteRequest: { Key: { PK: k.PK, SK: k.SK } } })));
  return keys.length;
}
