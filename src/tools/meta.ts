// src/tools/meta.ts

import { Tool } from '@modelcontextprotocol/sdk/types.js';
import { connectionManager } from '../connections/index.js';

export const listTablesTool: Tool = {
  name: 'db_list_tables',
  description: 'List all tables in the connected database',
  inputSchema: {
    type: 'object',
    properties: {
      connectionId: {
        type: 'string',
        description: 'Connection ID from db_connect',
      },
    },
    required: ['connectionId'],
  },
};

export const describeTableTool: Tool = {
  name: 'db_describe_table',
  description: 'Get table structure (columns, types, constraints)',
  inputSchema: {
    type: 'object',
    properties: {
      connectionId: {
        type: 'string',
        description: 'Connection ID from db_connect',
      },
      table: {
        type: 'string',
        description: 'Table name',
      },
    },
    required: ['connectionId', 'table'],
  },
};

export async function handleListTables(args: Record<string, unknown>): Promise<{ tables: string[] }> {
  const { connectionId } = args;
  const conn = connectionManager.getConnection(connectionId as string);
  const tables = await conn.listTables();
  return { tables };
}

export async function handleDescribeTable(args: Record<string, unknown>): Promise<{ columns: unknown[] }> {
  const { connectionId, table } = args;
  const conn = connectionManager.getConnection(connectionId as string);
  const columns = await conn.describeTable(table as string);
  return { columns };
}
