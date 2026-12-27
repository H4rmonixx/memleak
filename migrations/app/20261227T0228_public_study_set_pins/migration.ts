#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/581d073bfb0ff2ff3bb95919104f5de9dff0d4d88bb29951f09bf43b4e0bc261/contract';
import endContract from '../../snapshots/581d073bfb0ff2ff3bb95919104f5de9dff0d4d88bb29951f09bf43b4e0bc261/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/718e93d0c4102dadcf28071f3a1fa127668fa379b79abcc7ccbb6890304e2715/contract';
import startContract from '../../snapshots/718e93d0c4102dadcf28071f3a1fa127668fa379b79abcc7ccbb6890304e2715/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, primaryKey, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'study_set_pins',
        columns: [
          col('created_at', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('study_set_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('user_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['user_id', 'study_set_id'])],
      }),
      this.createIndex({
        schema: 'public',
        table: 'study_set_pins',
        index: 'study_set_pins_study_set_id_idx_177dfdf7',
        columns: ['study_set_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'study_set_pins',
        index: 'study_set_pins_user_id_idx_6c952402',
        columns: ['user_id'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'study_set_pins',
        foreignKey: {
          name: 'study_set_pins_study_set_id_fkey',
          columns: ['study_set_id'],
          references: { schema: 'public', table: 'study_sets', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'study_set_pins',
        foreignKey: {
          name: 'study_set_pins_user_id_fkey',
          columns: ['user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
