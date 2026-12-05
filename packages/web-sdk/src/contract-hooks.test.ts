import { describe, expect, it } from 'vitest';
import { createContractHooks } from './contract-hooks.js';

describe('createContractHooks', () => {
  it('exposes typed query and mutation hook builders', () => {
    const hooks = createContractHooks();
    expect(typeof hooks.useContractQuery).toBe('function');
    expect(typeof hooks.useContractMutation).toBe('function');
  });
});
