// src/tools/query.ts

import { Tool } from '@modelcontextprotocol/sdk/types.js';
import { connectionManager } from '../connections/index.js';

export const queryTool: Tool = {
  name: 'db_query',
  description: 'Execute a SELECT query on the database',
  inputSchema: {
    type: 'object',
    properties: {
      connectionId: {
        type: 'string',
        description: 'Connection ID from db_connect',
      },
      sql: {
        type: 'string',
        description: 'SQL SELECT query (use $1, $2 for PostgreSQL or ? for MySQL as placeholders)',
      },
      params: {
        type: 'array',
        description: 'Query parameters',
        items: { type: 'unknown' },
      },
    },
    required: ['connectionId', 'sql'],
  },
};

export async function handleQuery(args: Record<string, unknown>): Promise<{ results: unknown[] }> {
  const { connectionId, sql, params } = args;
  const conn = connectionManager.getConnection(connectionId as string);
  const results = await conn.query(sql as string, params as unknown[] | undefined);
  return { results };
}
