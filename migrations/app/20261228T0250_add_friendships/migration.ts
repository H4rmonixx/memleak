#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/581d073bfb0ff2ff3bb95919104f5de9dff0d4d88bb29951f09bf43b4e0bc261/contract';
import startContract from '../../snapshots/581d073bfb0ff2ff3bb95919104f5de9dff0d4d88bb29951f09bf43b4e0bc261/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/d079b4e38f13dbcb21f22953a7d336e8ed711d5da76d69f4fbe766c14eb30a17/contract';
import endContract from '../../snapshots/d079b4e38f13dbcb21f22953a7d336e8ed711d5da76d69f4fbe766c14eb30a17/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  fn,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'friendships',
        columns: [
          col('created_at', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('friend_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('user_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [
          primaryKey(['user_id', 'friend_id']),
          checkExpression('friendship_canonical_pair_c9d6cc28', sql`user_id < friend_id`),
        ],
      }),
      this.createIndex({
        schema: 'public',
        table: 'friendships',
        index: 'friendships_friend_id_idx_c4c059a1',
        columns: ['friend_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'friendships',
        index: 'friendships_user_id_idx_6c952402',
        columns: ['user_id'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'friendships',
        foreignKey: {
          name: 'friendships_friend_id_fkey',
          columns: ['friend_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'friendships',
        foreignKey: {
          name: 'friendships_user_id_fkey',
          columns: ['user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
