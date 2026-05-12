// src/index.ts

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import {
  connectTool, handleConnect,
  queryTool, handleQuery,
  executeTool, handleExecute,
  transactionTool, handleTransaction,
  batchTool, handleBatch,
  disconnectTool, handleDisconnect,
  listTablesTool, describeTableTool,
  handleListTables, handleDescribeTable,
} from './tools/index.js';
import { logger } from './utils/index.js';

const server = new Server(
  {
    name: 'db-mcp',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

const tools = [
  connectTool,
  queryTool,
  executeTool,
  transactionTool,
  batchTool,
  disconnectTool,
  listTablesTool,
  describeTableTool,
];

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    let result: unknown;

    switch (name) {
      case 'db_connect':
        result = await handleConnect(args as Record<string, unknown>);
        break;
      case 'db_query':
        result = await handleQuery(args as Record<string, unknown>);
        break;
      case 'db_execute':
        result = await handleExecute(args as Record<string, unknown>);
        break;
      case 'db_transaction':
        result = await handleTransaction(args as Record<string, unknown>);
        break;
      case 'db_batch':
        result = await handleBatch(args as Record<string, unknown>);
        break;
      case 'db_disconnect':
        result = await handleDisconnect(args as Record<string, unknown>);
        break;
      case 'db_list_tables':
        result = await handleListTables(args as Record<string, unknown>);
        break;
      case 'db_describe_table':
        result = await handleDescribeTable(args as Record<string, unknown>);
        break;
      default:
        throw new Error(`Unknown tool: ${name}`);
    }

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(result),
        },
      ],
    };
  } catch (error) {
    logger.error('Tool execution error:', error);
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({ error: error instanceof Error ? error.message : String(error) }),
        },
      ],
      isError: true,
    };
  }
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  logger.info('Database MCP Server started');
}

main().catch((error) => {
  logger.error('Server error:', error);
  process.exit(1);
});
