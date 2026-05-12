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
    const columns = Object.keys(data[0] as Record<string, unknown>);
    const placeholders = data.map((_, i) =>
      `(${columns.map((_, j) =>
        `$${i * columns.length + j + 1}`
      ).join(', ')})`
    ).join(', ');

    const allValues = data.flatMap(row => Object.values(row as Record<string, unknown>));
    const columnList = columns.join(', ');

    const sql = `INSERT INTO ${table} (${columnList}) VALUES ${placeholders}`;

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
