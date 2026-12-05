#!/usr/bin/env bash
# Generate one flavor and preset, then install, typecheck, test, and build.
# php-bridge is not a pnpm workspace: install and compile the TypeScript client,
# assert envelope unwrapping, and syntax-check the PHP client.
set -euo pipefail

export PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1
export TURBO_TELEMETRY_DISABLED=1

FLAVOR="${1:?flavor}"
PRESET="${2:?preset}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
DEST="/tmp/ysk-smoke-${FLAVOR}-${PRESET}"

rm -rf "$DEST"
cd "$ROOT"
pnpm --filter @ysk-kit/create-app start "$DEST" \
  --flavor "$FLAVOR" \
  --preset "$PRESET" \
  --db sqlite \
  --yes

if [[ "$FLAVOR" != "php-bridge" ]]; then
  for rel in \
    AGENTS.md \
    CLAUDE.md \
    GEMINI.md \
    .agents/skills/plan/SKILL.md \
    .agents/skills/implement/SKILL.md \
    .agents/skills/verify/SKILL.md \
    .agents/skills/review/SKILL.md \
    .claude/skills/plan/SKILL.md \
    .claude/skills/implement/SKILL.md \
    .claude/skills/verify/SKILL.md \
    .claude/skills/review/SKILL.md \
    docs/skills/index.md \
    docs/skills/plan-feature.md \
    docs/skills/clarify-feature.md \
    docs/skills/verify-change.md \
    docs/skills/review-change.md \
    docs/skills/security-review.md \
    docs/skills/db-migration.md \
    docs/skills/webhook-handling.md \
    docs/skills/desktop-electron.md \
    docs/skills/contract-change.md \
    docs/skills/debug-issue.md \
    docs/skills/llm-feature.md \
    docs/skills/error-log-review.md \
    docs/skills/supply-scan.md \
    docs/skills/audit-slice.md \
    docs/skills/add-module.md \
    docs/skills/test-plan.md \
    docs/skills/write-tests.md \
    docs/skills/ui-design.md \
    docs/skills/ui-review.md \
    docs/skills/layout-system.md \
    .cursor/rules/ysk-kit.mdc \
    .cursor/rules/contracts.mdc \
    .cursor/rules/tests.mdc \
    .cursor/rules/ui.mdc \
    .cursor/rules/security.mdc \
    .cursor/rules/desktop.mdc \
    docs/plans/_template.md \
    docs/plans/_template.zh.md \
    docs/plans/_template-lean.md \
    .github/copilot-instructions.md \
    .gemini/settings.json
  do
    if [[ ! -f "$DEST/$rel" ]]; then
      echo "missing agent guidance file: $rel"
      exit 1
    fi
  done
  if [[ -e "$DEST/.agents/skills/plan-feature/SKILL.md" || -e "$DEST/.agents/skills/security-review/SKILL.md" ]]; then
    echo "unexpected legacy skill wrapper in .agents/skills"
    exit 1
  fi
  grep -q AGENTS.md "$DEST/CLAUDE.md"
  grep -q AGENTS.md "$DEST/.gemini/settings.json"
  grep -q '## Current state and reuse' "$DEST/docs/plans/_template.md"
  grep -q '## Assumptions' "$DEST/docs/plans/_template.md"
  grep -q '## Options considered' "$DEST/docs/plans/_template.md"
  grep -q '## 現況與重用' "$DEST/docs/plans/_template.zh.md"
  grep -q '## 假設' "$DEST/docs/plans/_template.zh.md"
  grep -q '## 考慮過的方案' "$DEST/docs/plans/_template.zh.md"
fi

if [[ "$FLAVOR" == "php-bridge" ]]; then
  pnpm install --dir "$DEST/ts"
  pnpm exec tsc --pretty false --noEmit --esModuleInterop --module nodenext --moduleResolution nodenext --target es2022 \
    "$DEST/ts/src/client.ts"
  node --experimental-strip-types --input-type=module <<EOF
import { pathToFileURL } from 'node:url';
const { unwrapEnvelope, YskApiError } = await import(pathToFileURL('${DEST}/ts/src/client.ts').href);
const data = unwrapEnvelope({ ok: true, data: { status: 'ok' } });
if (data.status !== 'ok') process.exit(1);
let threw = false;
try {
  unwrapEnvelope({ ok: false, error: { code: 'NOPE', message: 'no' } });
} catch (error) {
  threw = error instanceof YskApiError && error.code === 'NOPE';
}
if (!threw) process.exit(1);
EOF
  pnpm exec tsc --pretty false --declaration --outDir "$DEST/ts/dist" --esModuleInterop --module nodenext --moduleResolution nodenext --target es2022 \
    "$DEST/ts/src/client.ts"
  if ! command -v php >/dev/null 2>&1; then
    if command -v apt-get >/dev/null 2>&1; then
      sudo apt-get update -y
      sudo apt-get install -y php-cli
    else
      echo "php CLI is required to lint php-bridge output" >&2
      exit 1
    fi
  fi
  php -l "$DEST/php/src/YskClient.php"
  exit 0
fi

cd "$DEST"
pnpm install
cp .env.example .env
if [[ -f apps/api/prisma/schema.prisma ]]; then
  pnpm db:generate
fi
pnpm typecheck
pnpm test
pnpm build
