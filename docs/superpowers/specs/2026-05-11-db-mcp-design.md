# Database MCP Server 设计文档

**日期**: 2026-05-11

## 1. 概述

创建一个数据库连接的MCP服务器，支持MySQL和PostgreSQL数据库，提供完整的CRUD操作、事务支持、批量操作和高级数据库特性。

## 2. 技术栈

| 组件 | 技术选择 |
|------|----------|
| 语言 | TypeScript |
| 运行时 | Node.js |
| MCP框架 | @modelcontextprotocol/sdk |
| MySQL驱动 | mysql2 |
| PostgreSQL驱动 | pg |

## 3. 功能列表

### 3.1 连接管理
- 建立数据库连接
- 连接池管理
- 断开连接
- 连接状态查询

### 3.2 CRUD操作
- **查询 (SELECT)**: 支持参数化查询，返回结果集
- **插入 (INSERT)**: 单条和批量插入
- **更新 (UPDATE)**: 参数化更新
- **删除 (DELETE)**: 参数化删除

### 3.3 事务支持
- 事务开始 (BEGIN)
- 事务提交 (COMMIT)
- 事务回滚 (ROLLBACK)

### 3.4 批量操作
- 批量插入
- 批量更新

### 3.5 高级特性
- 预编译语句 (Prepared Statements)
- 参数化查询 (防止SQL注入)
- SQL日志记录
- 错误处理和重试机制

### 3.6 辅助功能
- 列出数据库表
- 查看表结构

## 4. MCP工具定义

| 工具名 | 功能 | 参数 |
|--------|------|------|
| db_connect | 建立数据库连接 | type, host, port, user, password, database |
| db_query | 执行查询 | connectionId, sql, params |
| db_execute | 执行INSERT/UPDATE/DELETE | connectionId, sql, params |
| db_transaction | 事务操作 | connectionId, action (begin/commit/rollback) |
| db_batch | 批量操作 | connectionId, operation, table, data |
| db_disconnect | 断开连接 | connectionId |
| db_list_tables | 列出表 | connectionId |
| db_describe_table | 表结构查询 | connectionId, table |

## 5. 项目结构

```
db-mcp/
├── src/
│   ├── index.ts              # 入口文件
│   ├── types.ts             # 类型定义
│   ├── tools/
│   │   ├── connect.ts       # 连接工具
│   │   ├── query.ts         # 查询工具
│   │   ├── execute.ts       # 执行工具
│   │   ├── transaction.ts   # 事务工具
│   │   ├── batch.ts         # 批量操作工具
│   │   ├── disconnect.ts    # 断开连接工具
│   │   └── meta.ts          # 元数据工具
│   ├── connections/
│   │   └── manager.ts       # 连接管理器
│   └── utils/
│       └── logger.ts        # 日志工具
├── package.json
├── tsconfig.json
├── README.md
└── SPEC.md
```

## 6. 部署方式

- 打包为npm包
- 用户通过 `npx db-mcp` 或全局安装后启动
- 支持stdin/stdout通信模式

## 7. 错误处理

- 连接失败: 返回具体错误信息
- SQL执行失败: 返回错误码和消息
- 参数校验: 必填参数缺失时明确提示
