#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/3dfedfcd17528c143feb471183d052263df3e0bd77ad2062d8f5e85ad1f5eec3/contract';
import startContract from '../../snapshots/3dfedfcd17528c143feb471183d052263df3e0bd77ad2062d8f5e85ad1f5eec3/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/cd6ff46c875e08fab9583882644aa6d427deed5899fc041288c41850a1fca07c/contract';
import endContract from '../../snapshots/cd6ff46c875e08fab9583882644aa6d427deed5899fc041288c41850a1fca07c/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, primaryKey } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'login_attempt_counters',
        columns: [
          col('attempts', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('expires_at', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('key_hash', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['key_hash'])],
      }),
      this.createIndex({
        schema: 'public',
        table: 'login_attempt_counters',
        index: 'login_attempt_counters_expires_at_idx_35365ada',
        columns: ['expires_at'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
