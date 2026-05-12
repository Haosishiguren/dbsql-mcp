// src/tools/transaction.ts

import { Tool } from '@modelcontextprotocol/sdk/types.js';
import { connectionManager } from '../connections/index.js';

export const transactionTool: Tool = {
  name: 'db_transaction',
  description: 'Execute database transaction operations (begin, commit, rollback)',
  inputSchema: {
    type: 'object',
    properties: {
      connectionId: {
        type: 'string',
        description: 'Connection ID from db_connect',
      },
      action: {
        type: 'string',
        enum: ['begin', 'commit', 'rollback'],
        description: 'Transaction action',
      },
    },
    required: ['connectionId', 'action'],
  },
};

export async function handleTransaction(args: Record<string, unknown>): Promise<{ success: boolean }> {
  const { connectionId, action } = args;
  const conn = connectionManager.getConnection(connectionId as string);

  switch (action) {
    case 'begin':
      await conn.beginTransaction();
      break;
    case 'commit':
      await conn.commit();
      break;
    case 'rollback':
      await conn.rollback();
      break;
  }

  return { success: true };
}
