#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/15172f8cea5267ee64455a9652ca2c3ba88095f4bd650482fc9ba0db99a34084/contract';
import startContract from '../../snapshots/15172f8cea5267ee64455a9652ca2c3ba88095f4bd650482fc9ba0db99a34084/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/3dfedfcd17528c143feb471183d052263df3e0bd77ad2062d8f5e85ad1f5eec3/contract';
import endContract from '../../snapshots/3dfedfcd17528c143feb471183d052263df3e0bd77ad2062d8f5e85ad1f5eec3/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [this.dropTable({ schema: 'public', table: 'study_set_schedules' })];
  }
}

MigrationCLI.run(import.meta.url, M);
