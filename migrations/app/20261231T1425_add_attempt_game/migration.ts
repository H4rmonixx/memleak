#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/b1a1b8cc44e6f90ef62fd6f44b84eda2c701b32485ff9331473c381e1c1758e3/contract';
import startContract from '../../snapshots/b1a1b8cc44e6f90ef62fd6f44b84eda2c701b32485ff9331473c381e1c1758e3/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/c1443bcd0ef919086f7958c4cf4effe2a09363ab429fa7591c13a004f62bce3c/contract';
import endContract from '../../snapshots/c1443bcd0ef919086f7958c4cf4effe2a09363ab429fa7591c13a004f62bce3c/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'study_attempts',
        column: col('game', 'text', {
          notNull: true,
          default: lit('flashcards'),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'study_attempts',
        constraint: 'study_attempts_game_check_4672ef98',
        expression: sql`"game" IN ('flashcards', 'multiple_choice', 'type_answer')`,
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
