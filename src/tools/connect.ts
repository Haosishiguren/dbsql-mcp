// src/tools/connect.ts

import { Tool } from '@modelcontextprotocol/sdk/types.js';
import { connectionManager } from '../connections/index.js';
import { ConnectionConfig } from '../types.js';

export const connectTool: Tool = {
  name: 'db_connect',
  description: 'Establish a database connection (MySQL or PostgreSQL)',
  inputSchema: {
    type: 'object',
    properties: {
      type: {
        type: 'string',
        enum: ['mysql', 'postgres'],
        description: 'Database type',
      },
      host: {
        type: 'string',
        description: 'Database host',
      },
      port: {
        type: 'number',
        description: 'Database port (default: 3306 for MySQL, 5432 for PostgreSQL)',
      },
      user: {
        type: 'string',
        description: 'Database user',
      },
      password: {
        type: 'string',
        description: 'Database password',
      },
      database: {
        type: 'string',
        description: 'Database name',
      },
    },
    required: ['type', 'host', 'user', 'password', 'database'],
  },
};

export async function handleConnect(args: Record<string, unknown>): Promise<{ connectionId: string }> {
  const config: ConnectionConfig = {
    type: args.type as 'mysql' | 'postgres',
    host: args.host as string,
    port: (args.port as number) || (args.type === 'mysql' ? 3306 : 5432),
    user: args.user as string,
    password: args.password as string,
    database: args.database as string,
  };

  const info = await connectionManager.createConnection(config);
  return { connectionId: info.id };
}
