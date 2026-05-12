// src/connections/manager.ts

import { ConnectionConfig, ConnectionInfo } from '../types.js';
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
