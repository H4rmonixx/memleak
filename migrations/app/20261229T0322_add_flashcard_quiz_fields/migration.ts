#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/68eed6f277bf902ee06ab0c6ef2138ba19da8143d400bdc7c478ca53c85e08fe/contract';
import startContract from '../../snapshots/68eed6f277bf902ee06ab0c6ef2138ba19da8143d400bdc7c478ca53c85e08fe/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/7cf60fe89241f77a37a1da8fcaa0141dd9fb41fbe62699746051e27fc7795aee/contract';
import endContract from '../../snapshots/7cf60fe89241f77a37a1da8fcaa0141dd9fb41fbe62699746051e27fc7795aee/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'flashcards',
        column: col('accepted_answers', 'text[]', {
          notNull: true,
          default: lit([]),
          codecRef: { codecId: 'pg/text@1', many: true },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'flashcards',
        column: col('explanation', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'flashcards',
        column: col('wrong_answers', 'text[]', {
          notNull: true,
          default: lit([]),
          codecRef: { codecId: 'pg/text@1', many: true },
        }),
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'flashcards',
        constraint: 'flashcards_accepted_answers_elem_not_null_14d5addc',
        expression: sql`array_position("accepted_answers", NULL) IS NULL`,
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'flashcards',
        constraint: 'flashcards_wrong_answers_elem_not_null_3521260b',
        expression: sql`array_position("wrong_answers", NULL) IS NULL`,
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
