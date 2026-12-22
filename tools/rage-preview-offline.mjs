// Offline only: copy the current engine to a disposable directory and patch explicit anchors.
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = fileURLToPath(new URL('../', import.meta.url));
function replaceOne(text, from, to) {
  if (text.split(from).length !== 2) throw new Error('Audit anchor changed: ' + from);
  return text.replace(from, to);
}
function patch(dir, name, transform) {
  const path = join(dir, name);
  writeFileSync(path, transform(readFileSync(path, 'utf8')));
}
const args = process.argv.slice(2);
const selected = args.find(x => /^--progress=(0|25|50)$/.test(x));
const runBattleAudit = args.length === 1 && ['--battle', '--check'].includes(args[0]);
if (!runBattleAudit && (!selected || args.some(x => x !== selected && x !== '--late-gear') || args.filter(x => x === selected).length !== 1))
  throw new Error('Use --battle, --check or --progress=0|25|50 [--late-gear].');

const dir = mkdtempSync(join(tmpdir(), 'rage-preview-offline-'));
try {
  for (const name of ['src', 'config', 'tools', 'package.json', 'tsconfig.json'])
    cpSync(join(root, name), join(dir, name), { recursive: true });
  symlinkSync(resolve(root, 'node_modules'), join(dir, 'node_modules'), 'junction');
  patch(dir, 'src/core/battle.ts', text => {
    text = replaceOne(text, "  skillTiming?: 'rounds';", "  skillTiming?: 'rounds';\n  previewCharge?: 0 | 25 | 50;");
    return replaceOne(text, '[unit, BATTLE_RAGE.initial]', "[unit, BATTLE_RAGE.initial + (unit.side === 'player' && unit.slot === 0 ? options.previewCharge ?? 0 : 0)]");
  });
  let cmd;
  if (runBattleAudit) {
    patch(dir, 'tools/rage-timing-audit.ts', text => {
      const anchor = "if (BALANCE.battle.skillEveryRounds !== 3)";
      if (text.split(anchor).length !== 2) throw new Error('Audit entry changed');
      // Count guards in addition to the identical #115 early metrics.
      text = replaceOne(text, 'controls: boolean; multiTarget:', 'controls: boolean; guards: boolean; multiTarget:');
      text = replaceOne(text, "controls: event.signature?.effects.some(effect => effect.kind === 'slow') ?? false,", "controls: event.signature?.effects.some(effect => effect.kind === 'slow') ?? false,\n          guards: event.signature?.effects.some(effect => effect.kind === 'guard') ?? false,");
      text = replaceOne(text, 'controls: events.filter(e => e.controls).length,', 'controls: events.filter(e => e.controls).length,\n      guards: events.filter(e => e.guards).length,');
      // Reuse the actual measurement and summarization functions, not a duplicate formula.
      return text.slice(0, text.indexOf(anchor)) + readFileSync(join(root, 'tools/rage-preview-cases.txt'), 'utf8');
    });
    cmd = ['tools/rage-timing-audit.ts', '--hit-gain-study', ...(args[0] === '--check' ? ['--check'] : [])];
  } else {
    const charge = Number(selected.split('=')[1]);
    patch(dir, 'tools/sim.ts', text => replaceOne(text, 'runBattle(player, stageEnemyFormation(stage), rng, BATTLE_OPTIONS)',
      `runBattle(player, stageEnemyFormation(stage), rng, { ...BATTLE_OPTIONS, previewCharge: ${charge} })`));
    cmd = ['tools/sim.ts', '--with-mystery-shop', '--with-battle-pass', '--with-seven-day', '--with-stage-stars', '--paired-economy', '--with-free-recruit',
      ...(args.includes('--late-gear') ? ['--late-gear'] : [])];
    console.log('[离线主线预充] 仅玩家 1 号格 +' + charge);
  }
  const result = spawnSync(process.execPath, ['--import', 'tsx', ...cmd], { cwd: dir, stdio: 'inherit', env: { ...process.env, TZ: 'Asia/Tokyo' } });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exitCode = result.status ?? 1;
} finally {
  rmSync(dir, { recursive: true, force: true });
}
