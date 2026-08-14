/**
 * generate-zip.js
 * ----------------
 * Standalone Node.js script that programmatically bundles the entire
 * DevPulse MERN project (client + server + docs) into a single downloadable
 * archive: devpulse-mern-project.zip
 *
 * Usage:
 *   node generate-zip.js
 *
 * Requires the "jszip" package:
 *   npm install jszip
 *
 * The script walks the project tree from its own directory, skipping
 * heavy/irrelevant artifacts (node_modules, .git, dist, build, existing
 * zip output, env files with secrets), and writes every remaining file
 * into the archive while preserving the relative folder structure.
 */

const fs = require('fs');
const path = require('path');
let JSZip;

try {
  JSZip = require('jszip');
} catch (err) {
  console.error('\n❌ Missing dependency "jszip".');
  console.error('   Install it first with:  npm install jszip\n');
  process.exit(1);
}

const ROOT_DIR = __dirname;
const OUTPUT_FILENAME = 'devpulse-mern-project.zip';
const OUTPUT_PATH = path.join(ROOT_DIR, OUTPUT_FILENAME);

// Directories to skip entirely (never descended into)
const EXCLUDED_DIRS = new Set(['node_modules', '.git', 'dist', 'build', '.vite', 'coverage']);

// Exact filenames to skip (e.g. real secrets — we still bundle .env.example)
const EXCLUDED_FILES = new Set([OUTPUT_FILENAME, '.env', '.DS_Store']);

// File extensions considered "binary" and read without utf-8 decoding
const BINARY_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.gif', '.ico', '.woff', '.woff2', '.ttf']);

let fileCount = 0;
let totalBytes = 0;

/**
 * Recursively walks `dir`, adding every eligible file to the given
 * JSZip folder instance while mirroring the on-disk directory structure.
 */
function addDirectoryToZip(zipFolder, dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    const relativePath = path.relative(ROOT_DIR, fullPath);

    if (entry.isDirectory()) {
      if (EXCLUDED_DIRS.has(entry.name)) {
        console.log(`  ↷ skipping directory: ${relativePath}/`);
        continue;
      }
      const subFolder = zipFolder.folder(entry.name);
      addDirectoryToZip(subFolder, fullPath);
      continue;
    }

    if (EXCLUDED_FILES.has(entry.name)) {
      console.log(`  ↷ skipping file: ${relativePath}`);
      continue;
    }

    const ext = path.extname(entry.name).toLowerCase();
    const isBinary = BINARY_EXTENSIONS.has(ext);
    const fileBuffer = fs.readFileSync(fullPath);

    zipFolder.file(entry.name, fileBuffer, { binary: isBinary });

    fileCount += 1;
    totalBytes += fileBuffer.length;
    console.log(`  + added: ${relativePath} (${(fileBuffer.length / 1024).toFixed(1)} KB)`);
  }
}

async function main() {
  console.log('📦 DevPulse — bundling project into a downloadable ZIP...\n');

  const zip = new JSZip();
  addDirectoryToZip(zip, ROOT_DIR);

  console.log(`\n📊 Collected ${fileCount} files (${(totalBytes / 1024).toFixed(1)} KB uncompressed).`);
  console.log('🗜️  Compressing archive...');

  const content = await zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 9 }
  });

  fs.writeFileSync(OUTPUT_PATH, content);

  const stats = fs.statSync(OUTPUT_PATH);
  console.log(`\n✅ Done! Archive written to:`);
  console.log(`   ${OUTPUT_PATH}`);
  console.log(`   Size: ${(stats.size / 1024).toFixed(1)} KB\n`);
}

main().catch((err) => {
  console.error('❌ Failed to generate archive:', err);
  process.exit(1);
});
