// src/tools/disconnect.ts

import { Tool } from '@modelcontextprotocol/sdk/types.js';
import { connectionManager } from '../connections/index.js';

export const disconnectTool: Tool = {
  name: 'db_disconnect',
  description: 'Close a database connection',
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

export async function handleDisconnect(args: Record<string, unknown>): Promise<{ success: boolean }> {
  const { connectionId } = args;
  await connectionManager.closeConnection(connectionId as string);
  return { success: true };
}
