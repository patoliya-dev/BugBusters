#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/8fb6cab21ee7f37d8b12bc539f6e22b6d9dea97efb5907bd51394f0eff012e81/contract';
import endContract from '../../snapshots/8fb6cab21ee7f37d8b12bc539f6e22b6d9dea97efb5907bd51394f0eff012e81/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<never, End> {
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createSchema({ schema: 'catalog' }),
      this.createSchema({ schema: 'public' }),
      this.createSchema({ schema: 'todo' }),
      this.createNativeEnumType({
        schema: 'todo',
        typeName: 'Priority',
        members: ['low', 'medium', 'high'],
      }),
      this.createTable({
        schema: 'catalog',
        table: 'categories',
        columns: [
          col('color', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('created_at', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updated_at', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'todo',
        table: 'todos',
        columns: [
          col('category_id', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('completed', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('created_at', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('due_at', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('priority', '"todo"."Priority"', {
            notNull: true,
            default: lit('medium'),
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'todo.Priority' } },
          }),
          col('title', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updated_at', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'catalog',
        table: 'categories',
        constraint: 'categories_name_key',
        columns: ['name'],
      }),
      this.createIndex({
        schema: 'todo',
        table: 'todos',
        index: 'todos_category_id_idx_da7213d4',
        columns: ['category_id'],
      }),
      this.createIndex({
        schema: 'todo',
        table: 'todos',
        index: 'todos_completed_due_at_idx_7801a550',
        columns: ['completed', 'due_at'],
      }),
      this.addForeignKey({
        schema: 'todo',
        table: 'todos',
        foreignKey: {
          name: 'todos_category_id_fkey',
          columns: ['category_id'],
          references: { schema: 'catalog', table: 'categories', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
