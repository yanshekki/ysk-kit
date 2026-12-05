import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  checkCargoLayers,
  compressDiagnosticOutput,
  formatVerifyReport,
  runVerify,
} from './verify.js';

describe('ysk-kit verify', () => {
  it('compresses noisy turbo and vitest output to failing diagnostics only', () => {
    const raw = `
• turbo 2.11.13
• Packages in scope: @ysk-kit/api, @ysk-kit/sdk
@ysk-kit/sdk:test: cache hit, replaying logs 1234
@ysk-kit/sdk:test: ✓ src/http.test.ts (5 tests) 12ms
@ysk-kit/api:typecheck: src/app.ts:42:9 - error TS2322: Type 'number' is not assignable to type 'string'.
@ysk-kit/api:typecheck: src/app.ts:42:9 - error TS2322: Type 'number' is not assignable to type 'string'.
Tasks: 1 successful, 2 total
`;
    const lines = compressDiagnosticOutput(raw);
    expect(lines).toEqual([
      "@ysk-kit/api:typecheck: src/app.ts:42:9 - error TS2322: Type 'number' is not assignable to type 'string'.",
    ]);
  });

  it('prints a single token-lean line when all steps pass', () => {
    const root = mkdtempSync(join(tmpdir(), 'ysk-verify-ok-'));
    writeFileSync(join(root, 'package.json'), '{"name":"demo"}');
    const report = runVerify(root, {
      exec: () => ({ status: 0, stdout: 'all good', stderr: '' }),
    });
    expect(report.ok).toBe(true);
    const out = formatVerifyReport(report, true);
    expect(out.split('\n')).toHaveLength(1);
    expect(out).toContain('ysk-kit verify: ok (layers, typecheck, test, guardrails');
  });

  it('stops on first failing step and formats compact error report', () => {
    const root = mkdtempSync(join(tmpdir(), 'ysk-verify-fail-'));
    writeFileSync(join(root, 'package.json'), '{"name":"demo"}');
    const report = runVerify(root, {
      exec: (_cmd, args) => {
        if (args.includes('typecheck')) {
          return {
            status: 2,
            stdout: "src/foo.ts:10:5 - error TS2304: Cannot find name 'bar'.",
            stderr: '',
          };
        }
        return { status: 0, stdout: '', stderr: '' };
      },
    });
    expect(report.ok).toBe(false);
    const out = formatVerifyReport(report, true);
    expect(out).toContain('ysk-kit verify: fail [typecheck]');
    expect(out).toContain("src/foo.ts:10:5 - error TS2304: Cannot find name 'bar'.");
  });

  it('flags Cargo hexagonal layer violations in domain and application crates', () => {
    const root = mkdtempSync(join(tmpdir(), 'ysk-cargo-layer-'));
    writeFileSync(join(root, 'Cargo.toml'), '[workspace]\n');
    const violations = checkCargoLayers(root, () => ({
      status: 0,
      stdout: JSON.stringify({
        packages: [
          { name: 'ysk-domain', dependencies: [{ name: 'sqlx' }] },
          { name: 'ysk-application', dependencies: [{ name: 'ysk-domain' }, { name: 'axum' }] },
        ],
      }),
      stderr: '',
    }));
    expect(violations).toHaveLength(2);
    expect(violations[0]).toContain('ysk-domain -> sqlx');
    expect(violations[1]).toContain('ysk-application -> axum');
  });
});
