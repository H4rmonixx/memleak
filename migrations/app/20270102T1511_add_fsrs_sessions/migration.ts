#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/9e583610fc02b27608ef88f384364ded2e80156a9b08894e87f8cc5a635d4a34/contract';
import endContract from '../../snapshots/9e583610fc02b27608ef88f384364ded2e80156a9b08894e87f8cc5a635d4a34/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/c1443bcd0ef919086f7958c4cf4effe2a09363ab429fa7591c13a004f62bce3c/contract';
import startContract from '../../snapshots/c1443bcd0ef919086f7958c4cf4effe2a09363ab429fa7591c13a004f62bce3c/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';

const { sql: db } = postgres({ contract: contractFromJson<End>(endContract) });
const sessions = db.public.study_sessions;
const allSessions = sessions.select('id');

/** Active FSRS sessions of a set for which the user has a newer active one. */
const isReplaced: Parameters<typeof allSessions.where>[0] = (session, fns) =>
  fns.and(
    fns.eq(session.mode, 'spaced_repetition'),
    fns.eq(session.ended_at, null),
    fns.exists(
      sessions
        .as('newer')
        .select('id')
        .where((newer, { and, eq, gt }) =>
          and(
            eq(newer.user_id, session.user_id),
            eq(newer.study_set_id, session.study_set_id),
            eq(newer.mode, 'spaced_repetition'),
            eq(newer.ended_at, null),
            gt(newer.id, session.id),
          ),
        ),
    ),
  );

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      // The app never used it; only the seed added example rows.
      this.dropTable({ schema: 'public', table: 'flashcard_progress' }),
      this.createTable({
        schema: 'public',
        table: 'fsrs_cards',
        columns: [
          col('difficulty', 'float8', { notNull: true, codecRef: { codecId: 'pg/float8@1' } }),
          col('due_at', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('flashcard_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('lapses', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('last_reviewed_at', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('learning_step', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('question_side', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('repetitions', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('scheduled_days', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('stability', 'float8', { notNull: true, codecRef: { codecId: 'pg/float8@1' } }),
          col('state', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('study_session_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [
          primaryKey(['study_session_id', 'flashcard_id', 'question_side']),
          checkExpression(
            'fsrs_cards_question_side_check_e26b95d1',
            sql`"question_side" IN ('front', 'back')`,
          ),
          checkExpression(
            'fsrs_cards_state_check_75024d8c',
            sql`"state" IN ('new', 'learning', 'review', 'relearning')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'fsrs_days',
        columns: [
          col('day_starts_at', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('extra_new', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('extra_reviews', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('interday_studied', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('new_studied', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('reviews_studied', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('study_session_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['study_session_id', 'day_starts_at'])],
      }),
      this.addColumn({
        schema: 'public',
        table: 'study_attempts',
        column: col('previous_reviewed_at', 'timestamptz(3)', {
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'study_attempts',
        column: col('question_side', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'study_attempts',
        constraint: 'study_attempts_question_side_check_e26b95d1',
        expression: sql`"question_side" IN ('front', 'back')`,
      }),
      this.createIndex({
        schema: 'public',
        table: 'fsrs_cards',
        index: 'fsrs_cards_flashcard_id_idx_7e7e4f48',
        columns: ['flashcard_id'],
      }),
      // From now on a set has one active FSRS session. Older ones are canceled;
      // FSRS sessions have not saved any progress so far.
      this.dataTransform(this.endContract, 'cancel-replaced-fsrs-sessions', {
        check: () => allSessions.where(isReplaced).limit(1),
        run: () =>
          sessions
            .update((session) => ({
              ended_at: session.started_at,
              cancelled_at: session.started_at,
            }))
            .where(isReplaced),
      }),
      this.createIndex({
        schema: 'public',
        table: 'study_sessions',
        index: 'study_sessions_active_fsrs_23327d0c',
        columns: ['user_id', 'study_set_id'],
        extras: {
          where: sql`((mode = 'spaced_repetition'::text) AND (ended_at IS NULL))`,
          unique: true,
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'fsrs_cards',
        foreignKey: {
          name: 'fsrs_cards_flashcard_id_fkey',
          columns: ['flashcard_id'],
          references: { schema: 'public', table: 'flashcards', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'fsrs_cards',
        foreignKey: {
          name: 'fsrs_cards_study_session_id_fkey',
          columns: ['study_session_id'],
          references: { schema: 'public', table: 'study_sessions', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'fsrs_days',
        foreignKey: {
          name: 'fsrs_days_study_session_id_fkey',
          columns: ['study_session_id'],
          references: { schema: 'public', table: 'study_sessions', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
