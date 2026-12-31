#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/303f5b7dc00890e7b33880dcf15844e7fdac62dbe036e13dc1007a6c83cc85f7/contract';
import startContract from '../../snapshots/303f5b7dc00890e7b33880dcf15844e7fdac62dbe036e13dc1007a6c83cc85f7/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/b1a1b8cc44e6f90ef62fd6f44b84eda2c701b32485ff9331473c381e1c1758e3/contract';
import endContract from '../../snapshots/b1a1b8cc44e6f90ef62fd6f44b84eda2c701b32485ff9331473c381e1c1758e3/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    // Dropped and added again, so that existing rows also get a new, short code
    // from the default. Only the old codes are lost; old links stop working.
    return ['study_sessions', 'study_sets'].flatMap((table) => [
      this.dropColumn({ schema: 'public', table, column: 'link_code' }),
      this.addColumn({
        schema: 'public',
        table,
        column: col('link_code', 'text', {
          notNull: true,
          default: fn(
            sql`substr(translate(lower(encode(uuid_send(gen_random_uuid()), 'base64'::text)), '+/='::text, ''::text), 1, 8)`,
          ),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addUnique({
        schema: 'public',
        table,
        constraint: `${table}_link_code_key`,
        columns: ['link_code'],
      }),
    ]);
  }
}

MigrationCLI.run(import.meta.url, M);
