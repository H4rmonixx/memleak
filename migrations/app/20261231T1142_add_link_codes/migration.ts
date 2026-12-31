#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/303f5b7dc00890e7b33880dcf15844e7fdac62dbe036e13dc1007a6c83cc85f7/contract';
import endContract from '../../snapshots/303f5b7dc00890e7b33880dcf15844e7fdac62dbe036e13dc1007a6c83cc85f7/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/b5b14cecd0ee2c2ebc15088f028bd8c3d22772f78fa10811591c5f1ab89e2626/contract';
import startContract from '../../snapshots/b5b14cecd0ee2c2ebc15088f028bd8c3d22772f78fa10811591c5f1ab89e2626/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'study_sessions',
        column: col('link_code', 'text', {
          notNull: true,
          default: fn(sql`substr(replace((gen_random_uuid())::text, '-'::text, ''::text), 1, 12)`),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'study_sets',
        column: col('link_code', 'text', {
          notNull: true,
          default: fn(sql`substr(replace((gen_random_uuid())::text, '-'::text, ''::text), 1, 12)`),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addUnique({
        schema: 'public',
        table: 'study_sessions',
        constraint: 'study_sessions_link_code_key',
        columns: ['link_code'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'study_sets',
        constraint: 'study_sets_link_code_key',
        columns: ['link_code'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
