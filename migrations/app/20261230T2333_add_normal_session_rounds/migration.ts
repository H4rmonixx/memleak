#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/7cf60fe89241f77a37a1da8fcaa0141dd9fb41fbe62699746051e27fc7795aee/contract';
import startContract from '../../snapshots/7cf60fe89241f77a37a1da8fcaa0141dd9fb41fbe62699746051e27fc7795aee/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/b5b14cecd0ee2c2ebc15088f028bd8c3d22772f78fa10811591c5f1ab89e2626/contract';
import endContract from '../../snapshots/b5b14cecd0ee2c2ebc15088f028bd8c3d22772f78fa10811591c5f1ab89e2626/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  col,
  fn,
  lit,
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
        table: 'normal_round_cards',
        columns: [
          col('first_answer_correct', 'bool', { codecRef: { codecId: 'pg/bool@1' } }),
          col('flashcard_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('known_at', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('position', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('round_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['round_id', 'flashcard_id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'normal_rounds',
        columns: [
          col('ended_at', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('number', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('started_at', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('study_session_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'normal_session_cards',
        columns: [
          col('credit', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('flashcard_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('study_session_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['study_session_id', 'flashcard_id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'normal_rounds',
        constraint: 'normal_rounds_study_session_id_number_key',
        columns: ['study_session_id', 'number'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'normal_round_cards',
        index: 'normal_round_cards_flashcard_id_idx_7e7e4f48',
        columns: ['flashcard_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'normal_round_cards',
        index: 'normal_round_cards_round_id_idx_c0f9372a',
        columns: ['round_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'normal_rounds',
        index: 'normal_rounds_study_session_id_idx_295da207',
        columns: ['study_session_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'normal_session_cards',
        index: 'normal_session_cards_flashcard_id_idx_7e7e4f48',
        columns: ['flashcard_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'normal_session_cards',
        index: 'normal_session_cards_study_session_id_idx_295da207',
        columns: ['study_session_id'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'normal_round_cards',
        foreignKey: {
          name: 'normal_round_cards_flashcard_id_fkey',
          columns: ['flashcard_id'],
          references: { schema: 'public', table: 'flashcards', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'normal_round_cards',
        foreignKey: {
          name: 'normal_round_cards_round_id_fkey',
          columns: ['round_id'],
          references: { schema: 'public', table: 'normal_rounds', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'normal_rounds',
        foreignKey: {
          name: 'normal_rounds_study_session_id_fkey',
          columns: ['study_session_id'],
          references: { schema: 'public', table: 'study_sessions', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'normal_session_cards',
        foreignKey: {
          name: 'normal_session_cards_flashcard_id_fkey',
          columns: ['flashcard_id'],
          references: { schema: 'public', table: 'flashcards', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'normal_session_cards',
        foreignKey: {
          name: 'normal_session_cards_study_session_id_fkey',
          columns: ['study_session_id'],
          references: { schema: 'public', table: 'study_sessions', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
