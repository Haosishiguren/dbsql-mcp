// src/connections/mysql.ts

import mysql, { Pool, RowDataPacket, ResultSetHeader } from 'mysql2/promise';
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
    const [result] = await this.pool.execute<ResultSetHeader>(sql, params as (string | number | Date | Buffer | null)[]);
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
