import { GetCommand, PutCommand } from '@aws-sdk/lib-dynamodb';
import { DEFAULT_SETTINGS, SETTINGS, SettingsSchema, type Settings, userPk } from '@ps/shared';
import { docClient, tableName } from './client.js';

export async function getSettings(sub: string): Promise<Settings> {
  const result = await docClient().send(new GetCommand({ TableName: tableName(), Key: { PK: userPk(sub), SK: SETTINGS } }));
  const parsed = SettingsSchema.partial().safeParse(result.Item ?? {});
  const stored = parsed.success ? Object.fromEntries(Object.entries(parsed.data).filter(([, v]) => v !== undefined)) : {};
  return { ...DEFAULT_SETTINGS, ...stored };
}

export async function putSettings(sub: string, settings: Settings): Promise<Settings> {
  await docClient().send(
    new PutCommand({ TableName: tableName(), Item: { PK: userPk(sub), SK: SETTINGS, ...settings, updatedAt: new Date().toISOString() } }),
  );
  return settings;
}
