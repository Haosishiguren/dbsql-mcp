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
