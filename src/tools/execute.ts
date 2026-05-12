// src/tools/execute.ts

import { Tool } from '@modelcontextprotocol/sdk/types.js';
import { connectionManager } from '../connections/index.js';

export const executeTool: Tool = {
  name: 'db_execute',
  description: 'Execute INSERT, UPDATE, or DELETE operations',
  inputSchema: {
    type: 'object',
    properties: {
      connectionId: {
        type: 'string',
        description: 'Connection ID from db_connect',
      },
      sql: {
        type: 'string',
        description: 'SQL statement (use placeholders)',
      },
      params: {
        type: 'array',
        description: 'Statement parameters',
        items: { type: 'unknown' },
      },
    },
    required: ['connectionId', 'sql'],
  },
};

export async function handleExecute(args: Record<string, unknown>): Promise<{ affectedRows: number; insertId: number }> {
  const { connectionId, sql, params } = args;
  const conn = connectionManager.getConnection(connectionId as string);
  return conn.execute(sql as string, params as unknown[] | undefined);
}
