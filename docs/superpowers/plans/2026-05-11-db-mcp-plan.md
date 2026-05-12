# Database MCP Server Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 创建支持MySQL和PostgreSQL的数据库MCP服务器，提供完整的CRUD、事务、批量操作功能

**Architecture:** 使用@modelcontextprotocol/sdk构建MCP服务器，通过mysql2和pg驱动连接数据库，连接管理器统一管理连接池

**Tech Stack:** TypeScript, Node.js, @modelcontextprotocol/sdk, mysql2, pg

---

## 文件结构

```
db-mcp/
├── src/
│   ├── index.ts              # 入口文件 - MCP服务器初始化
│   ├── types.ts              # 类型定义
│   ├── tools/
│   │   ├── index.ts          # 工具导出
│   │   ├── connect.ts        # db_connect 工具
│   │   ├── query.ts          # db_query 工具
│   │   ├── execute.ts        # db_execute 工具
│   │   ├── transaction.ts    # db_transaction 工具
│   │   ├── batch.ts          # db_batch 工具
│   │   ├── disconnect.ts     # db_disconnect 工具
│   │   └── meta.ts          # db_list_tables, db_describe_table 工具
│   ├── connections/
│   │   ├── index.ts          # 连接管理导出
│   │   ├── manager.ts        # 连接管理器
│   │   ├── mysql.ts          # MySQL连接实现
│   │   └── postgres.ts       # PostgreSQL连接实现
│   └── utils/
│       ├── index.ts          # 工具导出
│       └── logger.ts         # 日志工具
├── package.json
├── tsconfig.json
└── README.md
```

---

## Task 1: 项目初始化

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`

- [ ] **Step 1: 创建 package.json**

```json
{
  "name": "db-mcp",
  "version": "1.0.0",
  "description": "Database MCP Server - MySQL & PostgreSQL support",
  "main": "dist/index.js",
  "type": "module",
  "scripts": {
    "build": "tsc",
    "start": "node dist/index.js",
    "dev": "tsx src/index.ts"
  },
  "keywords": ["mcp", "database", "mysql", "postgresql"],
  "license": "MIT",
  "dependencies": {
    "@modelcontextprotocol/sdk": "^1.0.0",
    "mysql2": "^3.9.0",
    "pg": "^8.11.0"
  },
  "devDependencies": {
    "@types/node": "^20.0.0",
    "@types/pg": "^8.10.0",
    "tsx": "^4.0.0",
    "typescript": "^5.0.0"
  }
}
```

- [ ] **Step 2: 创建 tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "lib": ["ES2022"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

- [ ] **Step 3: 安装依赖**

Run: `npm install`
Expected: 依赖安装完成

- [ ] **Step 4: Commit**

```bash
git add package.json tsconfig.json
git commit -m "chore: init project with package.json and tsconfig.json"
```

---

## Task 2: 类型定义

**Files:**
- Create: `src/types.ts`

- [ ] **Step 1: 创建类型定义文件**

```typescript
// src/types.ts

export type DatabaseType = 'mysql' | 'postgres';

export interface ConnectionConfig {
  type: DatabaseType;
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
}

export interface ConnectionInfo {
  id: string;
  config: ConnectionConfig;
  createdAt: Date;
}

export interface QueryParams {
  sql: string;
  params?: unknown[];
}

export interface ExecuteParams {
  sql: string;
  params?: unknown[];
}

export interface BatchParams {
  operation: 'insert' | 'update';
  table: string;
  data: Record<string, unknown>[];
  idColumn?: string;
}

export interface TransactionParams {
  action: 'begin' | 'commit' | 'rollback';
}

export type ToolInput<T> = T;
export type ToolOutput<T> = T;
```

- [ ] **Step 2: Commit**

```bash
git add src/types.ts
git commit -m "feat: add type definitions"
```

---

## Task 3: 日志工具

**Files:**
- Create: `src/utils/logger.ts`
- Create: `src/utils/index.ts`

- [ ] **Step 1: 创建日志工具**

```typescript
// src/utils/logger.ts

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

class Logger {
  private level: LogLevel = 'info';

  setLevel(level: LogLevel) {
    this.level = level;
  }

  private log(level: LogLevel, message: string, ...args: unknown[]) {
    const levels: Record<LogLevel, number> = {
      debug: 0,
      info: 1,
      warn: 2,
      error: 3,
    };

    if (levels[level] >= levels[this.level]) {
      const timestamp = new Date().toISOString();
      console.error(`[${timestamp}] [${level.toUpperCase()}]`, message, ...args);
    }
  }

  debug(message: string, ...args: unknown[]) {
    this.log('debug', message, ...args);
  }

  info(message: string, ...args: unknown[]) {
    this.log('info', message, ...args);
  }

  warn(message: string, ...args: unknown[]) {
    this.log('warn', message, ...args);
  }

  error(message: string, ...args: unknown[]) {
    this.log('error', message, ...args);
  }
}

export const logger = new Logger();
```

```typescript
// src/utils/index.ts

export { logger } from './logger.js';
```

- [ ] **Step 2: Commit**

```bash
git add src/utils/
git commit -m "feat: add logger utility"
```

---

## Task 4: 连接管理器

**Files:**
- Create: `src/connections/manager.ts`
- Create: `src/connections/mysql.ts`
- Create: `src/connections/postgres.ts`
- Create: `src/connections/index.ts`

- [ ] **Step 1: 创建 MySQL 连接实现**

```typescript
// src/connections/mysql.ts

import mysql, { Pool, PoolConnection, RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import { ConnectionConfig } from '../types.js';
import { logger } from '../utils/index.js';

export class MySQLConnection {
  private pool: Pool | null = null;
  private connectionId: string;

  constructor(connectionId: string) {
    this.connectionId = connectionId;
  }

  async connect(config: ConnectionConfig): Promise<void> {
    this.pool = mysql.createPool({
      host: config.host,
      port: config.port,
      user: config.user,
      password: config.password,
      database: config.database,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    });

    const connection = await this.pool.getConnection();
    connection.release();
    logger.info(`MySQL connection ${this.connectionId} established`);
  }

  async query<T>(sql: string, params?: unknown[]): Promise<T[]> {
    if (!this.pool) throw new Error('Connection not established');
    const [rows] = await this.pool.query<RowDataPacket[]>(sql, params);
    return rows as T[];
  }

  async execute(sql: string, params?: unknown[]): Promise<{ affectedRows: number; insertId: number }> {
    if (!this.pool) throw new Error('Connection not established');
    const [result] = await this.pool.execute<ResultSetHeader>(sql, params);
    return {
      affectedRows: result.affectedRows,
      insertId: result.insertId,
    };
  }

  async beginTransaction(): Promise<void> {
    if (!this.pool) throw new Error('Connection not established');
    const connection = await this.pool.getConnection();
    await connection.beginTransaction();
    connection.release();
  }

  async commit(): Promise<void> {
    if (!this.pool) throw new Error('Connection not established');
    const connection = await this.pool.getConnection();
    await connection.commit();
    connection.release();
  }

  async rollback(): Promise<void> {
    if (!this.pool) throw new Error('Connection not established');
    const connection = await this.pool.getConnection();
    await connection.rollback();
    connection.release();
  }

  async disconnect(): Promise<void> {
    if (this.pool) {
      await this.pool.end();
      this.pool = null;
      logger.info(`MySQL connection ${this.connectionId} closed`);
    }
  }

  async listTables(): Promise<string[]> {
    const rows = await this.query<{ table_name: string }>(
      'SELECT table_name FROM information_schema.tables WHERE table_schema = DATABASE()'
    );
    return rows.map(r => r.table_name);
  }

  async describeTable(table: string): Promise<Record<string, unknown>[]> {
    return this.query(`DESCRIBE \`${table}\``);
  }
}
```

- [ ] **Step 2: 创建 PostgreSQL 连接实现**

```typescript
// src/connections/postgres.ts

import pg, { Pool, QueryResult } from 'pg';
import { ConnectionConfig } from '../types.js';
import { logger } from '../utils/index.js';

const { Pool: PgPool } = pg;

export class PostgresConnection {
  private pool: Pool | null = null;
  private connectionId: string;

  constructor(connectionId: string) {
    this.connectionId = connectionId;
  }

  async connect(config: ConnectionConfig): Promise<void> {
    this.pool = new PgPool({
      host: config.host,
      port: config.port,
      user: config.user,
      password: config.password,
      database: config.database,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    });

    const client = await this.pool.connect();
    client.release();
    logger.info(`PostgreSQL connection ${this.connectionId} established`);
  }

  async query<T>(sql: string, params?: unknown[]): Promise<T[]> {
    if (!this.pool) throw new Error('Connection not established');
    const result: QueryResult<T> = await this.pool.query(sql, params);
    return result.rows;
  }

  async execute(sql: string, params?: unknown[]): Promise<{ affectedRows: number; insertId: number }> {
    if (!this.pool) throw new Error('Connection not established');
    const result = await this.pool.query(sql, params);
    return {
      affectedRows: result.rowCount || 0,
      insertId: 0,
    };
  }

  async beginTransaction(): Promise<void> {
    if (!this.pool) throw new Error('Connection not established');
    await this.pool.query('BEGIN');
  }

  async commit(): Promise<void> {
    if (!this.pool) throw new Error('Connection not established');
    await this.pool.query('COMMIT');
  }

  async rollback(): Promise<void> {
    if (!this.pool) throw new Error('Connection not established');
    await this.pool.query('ROLLBACK');
  }

  async disconnect(): Promise<void> {
    if (this.pool) {
      await this.pool.end();
      this.pool = null;
      logger.info(`PostgreSQL connection ${this.connectionId} closed`);
    }
  }

  async listTables(): Promise<string[]> {
    const rows = await this.query<{ table_name: string }>(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'"
    );
    return rows.map(r => r.table_name);
  }

  async describeTable(table: string): Promise<Record<string, unknown>[]> {
    return this.query(
      `SELECT column_name, data_type, is_nullable, column_default 
       FROM information_schema.columns 
       WHERE table_name = $1`,
      [table]
    );
  }
}
```

- [ ] **Step 3: 创建连接管理器**

```typescript
// src/connections/manager.ts

import { ConnectionConfig, ConnectionInfo, DatabaseType } from '../types.js';
import { MySQLConnection } from './mysql.js';
import { PostgresConnection } from './postgres.js';
import { logger } from '../utils/index.js';

type DatabaseConnection = MySQLConnection | PostgresConnection;

export class ConnectionManager {
  private connections: Map<string, { info: ConnectionInfo; conn: DatabaseConnection }> = new Map();

  private generateConnectionId(): string {
    return `conn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  async createConnection(config: ConnectionConfig): Promise<ConnectionInfo> {
    const connectionId = this.generateConnectionId();
    let conn: DatabaseConnection;

    if (config.type === 'mysql') {
      conn = new MySQLConnection(connectionId);
    } else if (config.type === 'postgres') {
      conn = new PostgresConnection(connectionId);
    } else {
      throw new Error(`Unsupported database type: ${config.type}`);
    }

    await conn.connect(config);

    const info: ConnectionInfo = {
      id: connectionId,
      config,
      createdAt: new Date(),
    };

    this.connections.set(connectionId, { info, conn });
    logger.info(`Connection ${connectionId} created for ${config.type} database ${config.database}`);

    return info;
  }

  getConnection(connectionId: string): DatabaseConnection {
    const entry = this.connections.get(connectionId);
    if (!entry) {
      throw new Error(`Connection ${connectionId} not found`);
    }
    return entry.conn;
  }

  getConnectionInfo(connectionId: string): ConnectionInfo | undefined {
    return this.connections.get(connectionId)?.info;
  }

  async closeConnection(connectionId: string): Promise<void> {
    const entry = this.connections.get(connectionId);
    if (!entry) {
      throw new Error(`Connection ${connectionId} not found`);
    }

    await entry.conn.disconnect();
    this.connections.delete(connectionId);
    logger.info(`Connection ${connectionId} closed`);
  }

  listConnections(): ConnectionInfo[] {
    return Array.from(this.connections.values()).map(entry => entry.info);
  }
}

export const connectionManager = new ConnectionManager();
```

```typescript
// src/connections/index.ts

export { ConnectionManager, connectionManager } from './manager.js';
export { MySQLConnection } from './mysql.js';
export { PostgresConnection } from './postgres.js';
```

- [ ] **Step 4: Commit**

```bash
git add src/connections/
git commit -m "feat: add connection manager with MySQL and PostgreSQL support"
```

---

## Task 5: MCP 工具实现

**Files:**
- Create: `src/tools/connect.ts`
- Create: `src/tools/query.ts`
- Create: `src/tools/execute.ts`
- Create: `src/tools/transaction.ts`
- Create: `src/tools/batch.ts`
- Create: `src/tools/disconnect.ts`
- Create: `src/tools/meta.ts`
- Create: `src/tools/index.ts`

- [ ] **Step 1: 创建 db_connect 工具**

```typescript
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
    port: args.port as number || (args.type === 'mysql' ? 3306 : 5432),
    user: args.user as string,
    password: args.password as string,
    database: args.database as string,
  };

  const info = await connectionManager.createConnection(config);
  return { connectionId: info.id };
}
```

- [ ] **Step 2: 创建 db_query 工具**

```typescript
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
```

- [ ] **Step 3: 创建 db_execute 工具**

```typescript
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
```

- [ ] **Step 4: 创建 db_transaction 工具**

```typescript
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
```

- [ ] **Step 5: 创建 db_batch 工具**

```typescript
// src/tools/batch.ts

import { Tool } from '@modelcontextprotocol/sdk/types.js';
import { connectionManager } from '../connections/index.js';

export const batchTool: Tool = {
  name: 'db_batch',
  description: 'Execute batch INSERT or UPDATE operations',
  inputSchema: {
    type: 'object',
    properties: {
      connectionId: {
        type: 'string',
        description: 'Connection ID from db_connect',
      },
      operation: {
        type: 'string',
        enum: ['insert', 'update'],
        description: 'Batch operation type',
      },
      table: {
        type: 'string',
        description: 'Table name',
      },
      data: {
        type: 'array',
        description: 'Array of records to insert/update',
        items: { type: 'object' },
      },
      idColumn: {
        type: 'string',
        description: 'Primary key column name for updates',
      },
    },
    required: ['connectionId', 'operation', 'table', 'data'],
  },
};

export async function handleBatch(args: Record<string, unknown>): Promise<{ affectedRows: number }> {
  const { connectionId, operation, table, data, idColumn } = args;
  const conn = connectionManager.getConnection(connectionId as string);

  if (!Array.isArray(data) || data.length === 0) {
    throw new Error('Data array must not be empty');
  }

  let affectedRows = 0;

  if (operation === 'insert') {
    const columns = Object.keys(data[0]);
    const placeholders = data.map((_, i) => 
      `(${columns.map((_, j) => 
        idColumn ? `$${i * columns.length + j + 1}` : '?'
      ).join(', ')})`
    ).join(', ');

    const allValues = data.flatMap(row => Object.values(row));
    const columnList = columns.join(', ');

    const sql = idColumn 
      ? `INSERT INTO ${table} (${columnList}) VALUES ${placeholders}`
      : `INSERT INTO ${table} (${columnList}) VALUES ${placeholders}`;

    const result = await conn.execute(sql, allValues);
    affectedRows = result.affectedRows;
  } else if (operation === 'update' && idColumn) {
    for (const row of data) {
      const rowData = row as Record<string, unknown>;
      const id = rowData[idColumn as string];
      delete rowData[idColumn as string];

      const setClause = Object.keys(rowData)
        .map((key, i) => `${key} = $${i + 1}`)
        .join(', ');

      const sql = `UPDATE ${table} SET ${setClause} WHERE ${idColumn} = $${Object.keys(rowData).length + 1}`;
      const result = await conn.execute(sql, [...Object.values(rowData), id]);
      affectedRows += result.affectedRows;
    }
  }

  return { affectedRows };
}
```

- [ ] **Step 6: 创建 db_disconnect 工具**

```typescript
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
```

- [ ] **Step 7: 创建元数据工具**

```typescript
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
```

- [ ] **Step 8: 创建工具导出文件**

```typescript
// src/tools/index.ts

export { connectTool, handleConnect } from './connect.js';
export { queryTool, handleQuery } from './query.js';
export { executeTool, handleExecute } from './execute.js';
export { transactionTool, handleTransaction } from './transaction.js';
export { batchTool, handleBatch } from './batch.js';
export { disconnectTool, handleDisconnect } from './meta.js';
export { listTablesTool, describeTableTool, handleListTables, handleDescribeTable } from './meta.js';
```

- [ ] **Step 9: Commit**

```bash
git add src/tools/
git commit -f "feat: add MCP tools implementation"
```

---

## Task 6: 主入口文件

**Files:**
- Create: `src/index.ts`

- [ ] **Step 1: 创建入口文件**

```typescript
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
  listTablesTool, handleListTables,
  describeTableTool, handleDescribeTable,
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
```

- [ ] **Step 2: 编译项目**

Run: `npm run build`
Expected: 编译成功，生成 dist/index.js

- [ ] **Step 3: Commit**

```bash
git add src/index.ts
git commit -m "feat: add main entry point for MCP server"
```

---

## Task 7: README 文档

**Files:**
- Create: `README.md`

- [ ] **Step 1: 创建 README**

```markdown
# Database MCP Server

A Model Context Protocol (MCP) server for database operations supporting MySQL and PostgreSQL.

## Features

- **Database Support**: MySQL and PostgreSQL
- **CRUD Operations**: Query, Insert, Update, Delete
- **Transaction Support**: Begin, Commit, Rollback
- **Batch Operations**: Batch Insert, Batch Update
- **Metadata**: List tables, Describe table structure

## Installation

```bash
npm install -g db-mcp
```

## Usage

### Start the server

```bash
npx db-mcp
```

### Available Tools

| Tool | Description |
|------|-------------|
| db_connect | Establish a database connection |
| db_query | Execute SELECT queries |
| db_execute | Execute INSERT/UPDATE/DELETE |
| db_transaction | Transaction operations |
| db_batch | Batch insert/update |
| db_disconnect | Close connection |
| db_list_tables | List database tables |
| db_describe_table | Show table structure |

## Example

```typescript
// Connect to MySQL
await tools.db_connect({
  type: 'mysql',
  host: 'localhost',
  port: 3306,
  user: 'root',
  password: 'password',
  database: 'mydb'
});

// Query data
await tools.db_query({
  connectionId: 'conn_xxx',
  sql: 'SELECT * FROM users WHERE id = ?',
  params: [1]
});
```

## License

MIT
```

- [ ] **Step 2: Commit**

```bash
git add README.md
git commit -m "docs: add README documentation"
```

---

## Task 8: 构建并准备发布

**Files:**
- Modify: `package.json` (添加 bin 字段)

- [ ] **Step 1: 更新 package.json 添加 bin 字段**

```json
{
  "bin": {
    "db-mcp": "./dist/index.js"
  }
}
```

- [ ] **Step 2: 重新编译**

Run: `npm run build`

- [ ] **Step 3: 测试运行**

Run: `node dist/index.js` (服务器应该启动并等待stdin输入)

- [ ] **Step 4: Commit**

```bash
git add package.json
git commit -m "chore: add bin field for npm publish"
```

- [ ] **Step 5: 发布到 npm (需要用户执行)**

Run: `npm publish`

---

## 实现计划总结

| Task | 描述 |
|------|------|
| Task 1 | 项目初始化 (package.json, tsconfig.json) |
| Task 2 | 类型定义 (src/types.ts) |
| Task 3 | 日志工具 (src/utils/) |
| Task 4 | 连接管理器 (src/connections/) |
| Task 5 | MCP 工具实现 (src/tools/) |
| Task 6 | 主入口文件 (src/index.ts) |
| Task 7 | README 文档 |
| Task 8 | 构建并准备发布 |

**Plan complete and saved to `docs/superpowers/plans/2026-05-11-db-mcp-plan.md`.**

Two execution options:

1. **Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

2. **Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

Which approach?
