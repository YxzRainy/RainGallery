import { K9_SPEC, createK9Kit } from './k9.js';
import { BARRETT_SPEC, createBarrettKit } from './barrett.js';
import { AK47_SPEC, createAK47Kit } from './ak47.js';
import { AWM_SPEC, createAWMKit } from './awm.js';

export const WEAPONS = {
  k9: K9_SPEC,
  barrett: BARRETT_SPEC,
  ak47: AK47_SPEC,
  awm: AWM_SPEC,
};

export const WEAPON_ORDER = ['barrett', 'awm', 'ak47', 'k9'];

export const KIT_FACTORIES = {
  k9: createK9Kit,
  barrett: createBarrettKit,
  ak47: createAK47Kit,
  awm: createAWMKit,
};
