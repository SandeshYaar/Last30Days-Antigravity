#!/usr/bin/env node
/**
 * Cross-platform installer for last30days for Antigravity.
 */
import { access, cp, mkdir, readdir, rm, stat } from 'node:fs/promises';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PLUGIN_DIR_NAME = 'last30days-antigravity';
const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(SCRIPT_DIR, '..');
const ITEMS_TO_COPY = ['plugin.json', 'README.md', 'CREDITS.md', 'LICENSE', 'NOTICE', 'assets', 'skills', 'docs'];

/**
 * Parse supported CLI arguments.
 * @param {string[]} argv Raw process arguments.
 * @returns {{ target: string, dryRun: boolean, force: boolean }}
 */
export function parseArgs(argv) {
  let target = path.join(homedir(), '.gemini', 'config', 'plugins', PLUGIN_DIR_NAME);
  let dryRun = false;
  let force = false;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--workspace') target = path.join(process.cwd(), '.agents', 'plugins', PLUGIN_DIR_NAME);
    else if (arg === '--target' && argv[i + 1]) { target = path.resolve(argv[i + 1]); i += 1; }
    else if (arg === '--dry-run') dryRun = true;
    else if (arg === '--force') force = true;
    else if (arg === '--help' || arg === '-h') {
      console.log('Usage: node scripts/install.mjs [--workspace] [--target <dir>] [--force] [--dry-run]');
      process.exit(0);
    } else throw new Error(`Unknown argument: ${arg}`);
  }
  return { target, dryRun, force };
}

/** @param {string} targetPath */
async function exists(targetPath) {
  try { await access(targetPath); return true; } catch { return false; }
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  console.log('\nlast30days for Antigravity Installer');
  console.log('Upstream credits: Matt Van Horn (@mvanhorn) — https://github.com/mvanhorn/last30days-skill (MIT)\n');
  const targetExists = await exists(options.target);
  if (targetExists && !options.force && (await readdir(options.target)).length > 0 && !options.dryRun) {
    throw new Error(`Destination already exists: ${options.target}. Re-run with --force to replace it.`);
  }
  if (options.dryRun) { console.log('[dry-run] Would copy:', ITEMS_TO_COPY.join(', ')); return; }
  if (targetExists && options.force) await rm(options.target, { recursive: true, force: true });
  await mkdir(options.target, { recursive: true });
  for (const item of ITEMS_TO_COPY) {
    const src = path.join(REPO_ROOT, item);
    const dst = path.join(options.target, item);
    await cp(src, dst, { recursive: (await stat(src)).isDirectory(), force: true });
  }
  console.log(`Installed last30days skill & engine to: ${options.target}`);
  console.log('Done! Invoke with /last30days or ask to research a topic from the last 30 days.');
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  main().catch((error) => { console.error(`Error: ${error instanceof Error ? error.message : String(error)}`); process.exit(1); });
}
