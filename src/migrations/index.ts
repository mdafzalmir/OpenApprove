import * as migration_20261215_185441_initial from './20261215_185441_initial';
import * as migration_20261215_190000_enable_rls from './20261215_190000_enable_rls';

export const migrations = [
  {
    up: migration_20261215_185441_initial.up,
    down: migration_20261215_185441_initial.down,
    name: '20261215_185441_initial'
  },
  {
    up: migration_20261215_190000_enable_rls.up,
    down: migration_20261215_190000_enable_rls.down,
    name: '20261215_190000_enable_rls'
  },
];
