#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/68eed6f277bf902ee06ab0c6ef2138ba19da8143d400bdc7c478ca53c85e08fe/contract';
import endContract from '../../snapshots/68eed6f277bf902ee06ab0c6ef2138ba19da8143d400bdc7c478ca53c85e08fe/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/cd6ff46c875e08fab9583882644aa6d427deed5899fc041288c41850a1fca07c/contract';
import startContract from '../../snapshots/cd6ff46c875e08fab9583882644aa6d427deed5899fc041288c41850a1fca07c/contract.json' with { type: 'json' };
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
        table: 'flashcard_images',
        columns: [
          col('byte_size', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('created_at', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('file_key', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('flashcard_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('height', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('side', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('width', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression('flashcard_images_side_check_6499da5a', sql`"side" IN ('front', 'back')`),
        ],
      }),
      this.addUnique({
        schema: 'public',
        table: 'flashcard_images',
        constraint: 'flashcard_images_file_key_key',
        columns: ['file_key'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'flashcard_images',
        constraint: 'flashcard_images_flashcard_id_side_key',
        columns: ['flashcard_id', 'side'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'flashcard_images',
        index: 'flashcard_images_flashcard_id_idx_7e7e4f48',
        columns: ['flashcard_id'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'flashcard_images',
        foreignKey: {
          name: 'flashcard_images_flashcard_id_fkey',
          columns: ['flashcard_id'],
          references: { schema: 'public', table: 'flashcards', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
