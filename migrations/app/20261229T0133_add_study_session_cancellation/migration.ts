#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/be8e14e9997033b78c834d27e052980477fef7486bf765bdf9c9fda03bedab65/contract';
import endContract from '../../snapshots/be8e14e9997033b78c834d27e052980477fef7486bf765bdf9c9fda03bedab65/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/d079b4e38f13dbcb21f22953a7d336e8ed711d5da76d69f4fbe766c14eb30a17/contract';
import startContract from '../../snapshots/d079b4e38f13dbcb21f22953a7d336e8ed711d5da76d69f4fbe766c14eb30a17/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'study_sessions',
        column: col('cancelled_at', 'timestamptz(3)', {
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
