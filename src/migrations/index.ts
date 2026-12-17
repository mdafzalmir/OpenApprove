import * as migration_20261215_185441_initial from './20261215_185441_initial';
import * as migration_20261215_190000_enable_rls from './20261215_190000_enable_rls';
import * as migration_20261216_074637_add_creative_links from './20261216_074637_add_creative_links';
import * as migration_20261216_083649_add_demo_flag from './20261216_083649_add_demo_flag';
import * as migration_20261217_142721_add_request_allow_multiple from './20261217_142721_add_request_allow_multiple';
import * as migration_20261217_144808_add_must_change_password from './20261217_144808_add_must_change_password';

export const migrations = [
  {
    up: migration_20261215_185441_initial.up,
    down: migration_20261215_185441_initial.down,
    name: '20261215_185441_initial',
  },
  {
    up: migration_20261215_190000_enable_rls.up,
    down: migration_20261215_190000_enable_rls.down,
    name: '20261215_190000_enable_rls',
  },
  {
    up: migration_20261216_074637_add_creative_links.up,
    down: migration_20261216_074637_add_creative_links.down,
    name: '20261216_074637_add_creative_links',
  },
  {
    up: migration_20261216_083649_add_demo_flag.up,
    down: migration_20261216_083649_add_demo_flag.down,
    name: '20261216_083649_add_demo_flag',
  },
  {
    up: migration_20261217_142721_add_request_allow_multiple.up,
    down: migration_20261217_142721_add_request_allow_multiple.down,
    name: '20261217_142721_add_request_allow_multiple',
  },
  {
    up: migration_20261217_144808_add_must_change_password.up,
    down: migration_20261217_144808_add_must_change_password.down,
    name: '20261217_144808_add_must_change_password'
  },
];
