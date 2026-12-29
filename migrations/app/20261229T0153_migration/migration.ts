#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/15172f8cea5267ee64455a9652ca2c3ba88095f4bd650482fc9ba0db99a34084/contract';
import endContract from '../../snapshots/15172f8cea5267ee64455a9652ca2c3ba88095f4bd650482fc9ba0db99a34084/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/be8e14e9997033b78c834d27e052980477fef7486bf765bdf9c9fda03bedab65/contract';
import startContract from '../../snapshots/be8e14e9997033b78c834d27e052980477fef7486bf765bdf9c9fda03bedab65/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'study_sessions',
        column: col('fsrs_settings', 'jsonb', { codecRef: { codecId: 'pg/jsonb@1' } }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
