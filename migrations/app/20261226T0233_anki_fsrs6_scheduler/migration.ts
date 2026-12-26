#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/59256bfbd44ed4b425005e90b3153f7feddd8d3731abb285b366594625eddf16/contract';
import startContract from '../../snapshots/59256bfbd44ed4b425005e90b3153f7feddd8d3731abb285b366594625eddf16/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/718e93d0c4102dadcf28071f3a1fa127668fa379b79abcc7ccbb6890304e2715/contract';
import endContract from '../../snapshots/718e93d0c4102dadcf28071f3a1fa127668fa379b79abcc7ccbb6890304e2715/contract.json' with { type: 'json' };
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
      this.createTable({
        schema: 'public',
        table: 'study_presets',
        columns: [
          col('algorithm_version', 'text', {
            notNull: true,
            default: lit('fsrs-6.6.2'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('created_at', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('desired_retention', 'float8', {
            notNull: true,
            default: lit(0.9),
            codecRef: { codecId: 'pg/float8@1' },
          }),
          col('fsrs_parameters', 'jsonb', { codecRef: { codecId: 'pg/jsonb@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('learning_steps_seconds', 'int4[]', {
            notNull: true,
            default: lit([60, 600]),
            codecRef: { codecId: 'pg/int4@1', many: true },
          }),
          col('maximum_interval_days', 'int4', {
            notNull: true,
            default: lit(36500),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('maximum_reviews_per_day', 'int4', {
            notNull: true,
            default: lit(200),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('new_cards_per_day', 'int4', {
            notNull: true,
            default: lit(20),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('relearning_steps_seconds', 'int4[]', {
            notNull: true,
            default: lit([600]),
            codecRef: { codecId: 'pg/int4@1', many: true },
          }),
          col('updated_at', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('user_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'study_presets_learning_steps_seconds_elem_not_null_993de1bc',
            sql`array_position("learning_steps_seconds", NULL) IS NULL`,
          ),
          checkExpression(
            'study_presets_relearning_steps_seconds_elem_not_null_907757bd',
            sql`array_position("relearning_steps_seconds", NULL) IS NULL`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'study_set_schedules',
        columns: [
          col('created_at', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('preset_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('study_set_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('user_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['user_id', 'study_set_id'])],
      }),
      this.addColumn({
        schema: 'public',
        table: 'flashcard_progress',
        column: col('difficulty', 'float8', { codecRef: { codecId: 'pg/float8@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'flashcard_progress',
        column: col('learning_step', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'flashcard_progress',
        column: col('scheduled_days', 'int4', {
          notNull: true,
          default: lit(0),
          codecRef: { codecId: 'pg/int4@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'flashcard_progress',
        column: col('stability', 'float8', { codecRef: { codecId: 'pg/float8@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'flashcard_progress',
        column: col('state', 'text', {
          notNull: true,
          default: lit('new'),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'study_attempts',
        column: col('difficulty', 'float8', { codecRef: { codecId: 'pg/float8@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'study_attempts',
        column: col('elapsed_days', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'study_attempts',
        column: col('learning_step_after', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'study_attempts',
        column: col('learning_step_before', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'study_attempts',
        column: col('next_due_at', 'timestamptz(3)', {
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'study_attempts',
        column: col('previous_difficulty', 'float8', { codecRef: { codecId: 'pg/float8@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'study_attempts',
        column: col('previous_due_at', 'timestamptz(3)', {
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'study_attempts',
        column: col('previous_scheduled_days', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'study_attempts',
        column: col('previous_stability', 'float8', { codecRef: { codecId: 'pg/float8@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'study_attempts',
        column: col('review_state_after', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'study_attempts',
        column: col('review_state_before', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'study_attempts',
        column: col('scheduled_days', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'study_attempts',
        column: col('scheduled_interval_seconds', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'study_attempts',
        column: col('stability', 'float8', { codecRef: { codecId: 'pg/float8@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'study_sessions',
        column: col('day_rollover_hour', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'study_sessions',
        column: col('study_preset_id', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'study_sessions',
        column: col('time_zone', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'users',
        column: col('day_rollover_hour', 'int4', {
          notNull: true,
          default: lit(4),
          codecRef: { codecId: 'pg/int4@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'users',
        column: col('time_zone', 'text', {
          notNull: true,
          default: lit('UTC'),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'flashcard_progress',
        constraint: 'flashcard_progress_state_check_75024d8c',
        expression: sql`"state" IN ('new', 'learning', 'review', 'relearning')`,
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'study_attempts',
        constraint: 'study_attempts_review_state_after_check_48fbc5a6',
        expression: sql`"review_state_after" IN ('new', 'learning', 'review', 'relearning')`,
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'study_attempts',
        constraint: 'study_attempts_review_state_before_check_93767061',
        expression: sql`"review_state_before" IN ('new', 'learning', 'review', 'relearning')`,
      }),
      this.addUnique({
        schema: 'public',
        table: 'study_presets',
        constraint: 'study_presets_user_id_id_key',
        columns: ['user_id', 'id'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'study_presets',
        constraint: 'study_presets_user_id_name_key',
        columns: ['user_id', 'name'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'flashcard_progress',
        index: 'flashcard_progress_user_id_state_next_review_at_idx_487b9c57',
        columns: ['user_id', 'state', 'next_review_at'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'study_presets',
        index: 'study_presets_user_id_idx_6c952402',
        columns: ['user_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'study_sessions',
        index: 'study_sessions_study_preset_id_idx_056377e9',
        columns: ['study_preset_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'study_sessions',
        index: 'study_sessions_user_id_study_preset_id_idx_1ebae99f',
        columns: ['user_id', 'study_preset_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'study_set_schedules',
        index: 'study_set_schedules_study_set_id_idx_177dfdf7',
        columns: ['study_set_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'study_set_schedules',
        index: 'study_set_schedules_user_id_idx_6c952402',
        columns: ['user_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'study_set_schedules',
        index: 'study_set_schedules_user_id_preset_id_idx_3a3bc72f',
        columns: ['user_id', 'preset_id'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'study_presets',
        foreignKey: {
          name: 'study_presets_user_id_fkey',
          columns: ['user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'study_sessions',
        foreignKey: {
          name: 'study_sessions_user_id_study_preset_id_fkey',
          columns: ['user_id', 'study_preset_id'],
          references: { schema: 'public', table: 'study_presets', columns: ['user_id', 'id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'study_set_schedules',
        foreignKey: {
          name: 'study_set_schedules_study_set_id_fkey',
          columns: ['study_set_id'],
          references: { schema: 'public', table: 'study_sets', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'study_set_schedules',
        foreignKey: {
          name: 'study_set_schedules_user_id_fkey',
          columns: ['user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'study_set_schedules',
        foreignKey: {
          name: 'study_set_schedules_user_id_preset_id_fkey',
          columns: ['user_id', 'preset_id'],
          references: { schema: 'public', table: 'study_presets', columns: ['user_id', 'id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
