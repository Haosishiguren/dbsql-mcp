// src/connections/postgres.ts

import pg, { Pool, QueryResult, QueryResultRow } from 'pg';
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

  async query<T = unknown>(sql: string, params?: unknown[]): Promise<T[]> {
    if (!this.pool) throw new Error('Connection not established');
    const result = await this.pool.query(sql, params);
    return result.rows as T[];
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
