import { GetCommand, PutCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import {
  EMPTY_PROGRESS,
  EMPTY_STATS,
  PROGRESS_SK_PREFIX,
  ProgressSchema,
  STATS,
  StatsSchema,
  progressSk,
  userPk,
  type BatchResult,
  type Progress,
  type Stats,
} from '@ps/shared';
import { docClient, tableName } from './client.js';
import { queryAll } from './query.js';

function toProgress(item: Record<string, unknown> | undefined): Progress {
  const parsed = ProgressSchema.safeParse(item ?? {});
  return parsed.success ? parsed.data : EMPTY_PROGRESS;
}

export async function getProgress(sub: string, sourceKey: string): Promise<Progress & { updatedAt: string | null }> {
  const result = await docClient().send(new GetCommand({ TableName: tableName(), Key: { PK: userPk(sub), SK: progressSk(sourceKey) } }));
  const updatedAt = result.Item?.updatedAt;
  return { ...toProgress(result.Item), updatedAt: typeof updatedAt === 'string' ? updatedAt : null };
}

export async function listProgress(sub: string): Promise<Record<string, Progress & { updatedAt: string | null }>> {
  const items = await queryAll({
    KeyConditionExpression: 'PK = :pk AND begins_with(SK, :sk)',
    ExpressionAttributeValues: { ':pk': userPk(sub), ':sk': PROGRESS_SK_PREFIX },
  });
  return Object.fromEntries(
    items.map((item) => [
      String(item.SK).slice(PROGRESS_SK_PREFIX.length),
      { ...toProgress(item), updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : null },
    ]),
  );
}

export async function putProgress(sub: string, sourceKey: string, progress: Progress): Promise<Progress> {
  await docClient().send(
    new PutCommand({
      TableName: tableName(),
      Item: { PK: userPk(sub), SK: progressSk(sourceKey), ...progress, updatedAt: new Date().toISOString() },
    }),
  );
  return progress;
}

export async function getStats(sub: string): Promise<Stats> {
  const result = await docClient().send(new GetCommand({ TableName: tableName(), Key: { PK: userPk(sub), SK: STATS } }));
  const parsed = StatsSchema.partial().safeParse(result.Item ?? {});
  return parsed.success ? { ...EMPTY_STATS, ...Object.fromEntries(Object.entries(parsed.data).filter(([, v]) => v !== undefined)) } : EMPTY_STATS;
}

export async function recordBatch(sub: string, sourceKey: string, result: BatchResult): Promise<Stats> {
  await putProgress(sub, sourceKey, result.progress);
  const updated = await docClient().send(
    new UpdateCommand({
      TableName: tableName(),
      Key: { PK: userPk(sub), SK: STATS },
      UpdateExpression: 'ADD batches :one, reviewed :reviewed, kept :kept, removed :removed, bytesFreed :bytes SET lastBatchAt = :at',
      ExpressionAttributeValues: {
        ':one': 1,
        ':reviewed': result.reviewed,
        ':kept': result.kept,
        ':removed': result.removed,
        ':bytes': result.bytesFreed,
        ':at': new Date().toISOString(),
      },
      ReturnValues: 'ALL_NEW',
    }),
  );
  const parsed = StatsSchema.partial().safeParse(updated.Attributes ?? {});
  return parsed.success ? { ...EMPTY_STATS, ...Object.fromEntries(Object.entries(parsed.data).filter(([, v]) => v !== undefined)) } : EMPTY_STATS;
}
