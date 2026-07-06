// Regenerates THIRD-PARTY-NOTICES.txt: the attribution file for the open-source
// packages bundled into the frontend build. Satisfies the notice-inclusion
// clause of the MIT/BSD/ISC licenses by reproducing each package's copyright
// and license text.
//
//   node apps/frontend/scripts/generate-licenses.mjs
//
// Reads the frontend production dependency tree via `pnpm licenses list`
// (pnpm's non-flat node_modules is not readable by license-checker), then pulls
// each package's LICENSE file from disk. Output lands in public/ so Vite copies
// it verbatim into dist/. Commit the result; rerun after dependency changes.

import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const OUTPUT = resolve(scriptDir, '../public/THIRD-PARTY-NOTICES.txt');

// Packages pnpm cannot resolve an SPDX id for, corrected against the upstream
// repository's LICENSE file. Keep this list tiny and cite the source.
const LICENSE_OVERRIDES = {
  // github.com/fabiospampinato/khroma/blob/master/license — MIT.
  khroma: 'MIT',
};

const LICENSE_FILE_PATTERN = /^(LICENSE|LICENCE|COPYING|NOTICE)($|[.-])/i;

function readLicenseText(packagePath) {
  if (!packagePath) return null;
  try {
    const match = readdirSync(packagePath).find((name) => LICENSE_FILE_PATTERN.test(name));
    if (!match) return null;
    return readFileSync(join(packagePath, match), 'utf8').trim();
  } catch {
    return null;
  }
}

function collect() {
  const raw = execFileSync(
    'pnpm',
    ['--filter', 'frontend', 'licenses', 'list', '--prod', '--json'],
    { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 },
  );

  const byLicense = JSON.parse(raw);
  const packages = [];

  for (const [reportedLicense, entries] of Object.entries(byLicense)) {
    for (const entry of entries) {
      const license = LICENSE_OVERRIDES[entry.name] ?? reportedLicense;
      const version = Array.isArray(entry.versions)
        ? entry.versions[entry.versions.length - 1]
        : entry.version;
      const path = Array.isArray(entry.paths) ? entry.paths[0] : entry.path;

      packages.push({
        name: entry.name,
        version,
        license,
        author: entry.author ?? null,
        homepage: entry.homepage ?? null,
        text: readLicenseText(path),
      });
    }
  }

  packages.sort((a, b) => a.name.localeCompare(b.name));
  return packages;
}

function render(packages) {
  const generatedAt = new Date().toISOString().slice(0, 10);
  const lines = [
    'THIRD-PARTY SOFTWARE NOTICES',
    '',
    'Mellon bundles the open-source packages listed below into its frontend',
    'build. Each is distributed under its own license; copyright remains with the',
    `respective authors. Generated ${generatedAt} from the production dependency`,
    'tree (pnpm licenses list --prod).',
    '',
    '='.repeat(78),
    '',
  ];

  for (const pkg of packages) {
    lines.push(`${pkg.name}@${pkg.version} — ${pkg.license}`);
    if (pkg.author) lines.push(pkg.author);
    if (pkg.homepage) lines.push(pkg.homepage);
    lines.push('');
    lines.push(
      pkg.text ??
        `License text not bundled with the package. See ${pkg.homepage ?? 'the project repository'} (SPDX: ${pkg.license}).`,
    );
    lines.push('');
    lines.push('-'.repeat(78));
    lines.push('');
  }

  return `${lines.join('\n')}\n`;
}

const packages = collect();
writeFileSync(OUTPUT, render(packages));
console.log(`Wrote notices for ${packages.length} packages to ${OUTPUT}`);
