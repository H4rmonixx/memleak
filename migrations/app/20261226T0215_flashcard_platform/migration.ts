#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/4e36acb9fa2f1a01efd886c179947d472e806f10834fbf2cf5ae9d77afeaf7d0/contract';
import startContract from '../../snapshots/4e36acb9fa2f1a01efd886c179947d472e806f10834fbf2cf5ae9d77afeaf7d0/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/59256bfbd44ed4b425005e90b3153f7feddd8d3731abb285b366594625eddf16/contract';
import endContract from '../../snapshots/59256bfbd44ed4b425005e90b3153f7feddd8d3731abb285b366594625eddf16/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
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
      ...this.renameTable({ schema: 'public', table: 'User', to: 'users' }),
      this.createTable({
        schema: 'public',
        table: 'flashcard_progress',
        columns: [
          col('ease_factor', 'float8', {
            notNull: true,
            default: lit(2.5),
            codecRef: { codecId: 'pg/float8@1' },
          }),
          col('flashcard_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('interval_days', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('lapses', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('last_reviewed_at', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('next_review_at', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('repetitions', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('updated_at', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('user_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['user_id', 'flashcard_id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'flashcards',
        columns: [
          col('back', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('created_at', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('front', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('position', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('study_set_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('updated_at', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'login_sessions',
        columns: [
          col('created_at', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('expires_at', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('revoked_at', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('token_hash', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('user_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'study_attempts',
        columns: [
          col('answered_at', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('flashcard_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('is_correct', 'bool', { notNull: true, codecRef: { codecId: 'pg/bool@1' } }),
          col('rating', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('response_time_ms', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('study_session_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'study_attempts_rating_check_b87cc3d3',
            sql`"rating" IN ('again', 'hard', 'good', 'easy')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'study_sessions',
        columns: [
          col('ended_at', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('mode', 'text', {
            notNull: true,
            default: lit('normal'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('started_at', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('study_set_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('user_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'study_sessions_mode_check_1b2565eb',
            sql`"mode" IN ('normal', 'spaced_repetition')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'study_set_shares',
        columns: [
          col('created_at', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('permission', 'text', {
            notNull: true,
            default: lit('read'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('study_set_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('user_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [
          primaryKey(['study_set_id', 'user_id']),
          checkExpression(
            'study_set_shares_permission_check_d2c425bb',
            sql`"permission" IN ('read', 'edit')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'study_sets',
        columns: [
          col('created_at', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('is_public', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('owner_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('title', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updated_at', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addColumn({
        schema: 'public',
        table: 'users',
        column: col('updated_at', 'timestamptz(3)', {
          notNull: true,
          default: fn(sql`now()`),
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.addColumnWithTemporaryDefault({
        schema: 'public',
        table: 'users',
        column: 'password_hash',
        type: 'text',
        temporaryDefault: sql`''`,
      }),
      this.addUnique({
        schema: 'public',
        table: 'login_sessions',
        constraint: 'login_sessions_token_hash_key',
        columns: ['token_hash'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'flashcard_progress',
        index: 'flashcard_progress_flashcard_id_idx_7e7e4f48',
        columns: ['flashcard_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'flashcard_progress',
        index: 'flashcard_progress_user_id_idx_6c952402',
        columns: ['user_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'flashcard_progress',
        index: 'flashcard_progress_user_id_next_review_at_idx_8ea0b1b0',
        columns: ['user_id', 'next_review_at'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'flashcards',
        index: 'flashcards_study_set_id_idx_177dfdf7',
        columns: ['study_set_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'flashcards',
        index: 'flashcards_study_set_id_position_idx_8ab1800f',
        columns: ['study_set_id', 'position'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'login_sessions',
        index: 'login_sessions_user_id_expires_at_idx_d5534b1f',
        columns: ['user_id', 'expires_at'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'login_sessions',
        index: 'login_sessions_user_id_idx_6c952402',
        columns: ['user_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'study_attempts',
        index: 'study_attempts_flashcard_id_answered_at_idx_f3f97a18',
        columns: ['flashcard_id', 'answered_at'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'study_attempts',
        index: 'study_attempts_flashcard_id_idx_7e7e4f48',
        columns: ['flashcard_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'study_attempts',
        index: 'study_attempts_study_session_id_answered_at_idx_cc0cf837',
        columns: ['study_session_id', 'answered_at'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'study_attempts',
        index: 'study_attempts_study_session_id_idx_295da207',
        columns: ['study_session_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'study_sessions',
        index: 'study_sessions_study_set_id_idx_177dfdf7',
        columns: ['study_set_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'study_sessions',
        index: 'study_sessions_user_id_idx_6c952402',
        columns: ['user_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'study_sessions',
        index: 'study_sessions_user_id_started_at_idx_beb66913',
        columns: ['user_id', 'started_at'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'study_set_shares',
        index: 'study_set_shares_study_set_id_idx_177dfdf7',
        columns: ['study_set_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'study_set_shares',
        index: 'study_set_shares_user_id_idx_6c952402',
        columns: ['user_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'study_sets',
        index: 'study_sets_owner_id_idx_ade9f347',
        columns: ['owner_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'study_sets',
        index: 'study_sets_owner_id_updated_at_idx_08c99452',
        columns: ['owner_id', 'updated_at'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'flashcard_progress',
        foreignKey: {
          name: 'flashcard_progress_flashcard_id_fkey',
          columns: ['flashcard_id'],
          references: { schema: 'public', table: 'flashcards', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'flashcard_progress',
        foreignKey: {
          name: 'flashcard_progress_user_id_fkey',
          columns: ['user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'flashcards',
        foreignKey: {
          name: 'flashcards_study_set_id_fkey',
          columns: ['study_set_id'],
          references: { schema: 'public', table: 'study_sets', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'login_sessions',
        foreignKey: {
          name: 'login_sessions_user_id_fkey',
          columns: ['user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'study_attempts',
        foreignKey: {
          name: 'study_attempts_flashcard_id_fkey',
          columns: ['flashcard_id'],
          references: { schema: 'public', table: 'flashcards', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'study_attempts',
        foreignKey: {
          name: 'study_attempts_study_session_id_fkey',
          columns: ['study_session_id'],
          references: { schema: 'public', table: 'study_sessions', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'study_sessions',
        foreignKey: {
          name: 'study_sessions_study_set_id_fkey',
          columns: ['study_set_id'],
          references: { schema: 'public', table: 'study_sets', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'study_sessions',
        foreignKey: {
          name: 'study_sessions_user_id_fkey',
          columns: ['user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'study_set_shares',
        foreignKey: {
          name: 'study_set_shares_study_set_id_fkey',
          columns: ['study_set_id'],
          references: { schema: 'public', table: 'study_sets', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'study_set_shares',
        foreignKey: {
          name: 'study_set_shares_user_id_fkey',
          columns: ['user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'study_sets',
        foreignKey: {
          name: 'study_sets_owner_id_fkey',
          columns: ['owner_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
