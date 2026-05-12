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
