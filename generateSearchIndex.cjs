const fs = require('fs');
const path = require('path');

const OBSIDIAN_VAULT = path.join(process.env.HOME, 'Obsidian');
const EXCLUDE_DIRS = new Set(['.obsidian']);
const EXCLUDE_FILES = new Set(['.DS_Store']);

function detectSource(filePath) {
  const rel = path.relative(OBSIDIAN_VAULT, filePath);
  if (rel.startsWith('ChatGPT Brain')) return 'ChatGPT';
  if (rel.startsWith('Claude Brain')) return 'Claude';
  if (rel.startsWith('GitHub Brain')) return 'GitHub';
  if (rel.startsWith('Google Brain')) return 'Google';
  if (rel.startsWith('Sessions')) return 'Session';
  if (rel.startsWith('Decisions')) return 'Decision';
  if (rel.startsWith('Projects')) return 'Project';
  if (rel.startsWith('Patterns')) return 'Pattern';
  if (rel.startsWith('Knowledge')) return 'Knowledge';
  return 'Other';
}

function walkDir(dir) {
  const entries = [];
  try {
    const items = fs.readdirSync(dir, { withFileTypes: true });
    for (const item of items) {
      if (EXCLUDE_DIRS.has(item.name)) continue;
      const fullPath = path.join(dir, item.name);
      if (item.isDirectory()) entries.push(...walkDir(fullPath));
      else if (item.isFile() && item.name.endsWith('.md') && !EXCLUDE_FILES.has(item.name)) entries.push(fullPath);
    }
  } catch (e) {}
  return entries;
}

console.log('Generating search index...');
const files = walkDir(OBSIDIAN_VAULT);
const sourceColor = {
  ChatGPT:'#19c37d', Claude:'#cc7f5d', GitHub:'#6e5494', Google:'#4285f4',
  Session:'#d4a359', Decision:'#ef4444', Project:'#22c55e', Pattern:'#8b5cf6', Knowledge:'#3b82f6'
};

const docs = [];
files.forEach(filePath => {
  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    const relPath = path.relative(OBSIDIAN_VAULT, filePath);
    const fileName = path.basename(filePath, '.md');

    // Extract title from first heading or filename
    const titleMatch = raw.match(/^#\s+(.+)/m);
    const title = titleMatch ? titleMatch[1].trim() : fileName.replace(/-/g, ' ');

    // Extract snippet (first significant paragraph)
    const content = raw.replace(/^---[\s\S]*?---\n/, '').trim();
    const snippet = content
      .replace(/#{1,6}\s+/g, '')
      .replace(/\[\[([^\]]+)\]\]/g, '$1')
      .replace(/[*_~`]/g, '')
      .split('\n')
      .filter(l => l.trim().length > 20)
      .slice(0, 2)
      .join(' ')
      .substring(0, 300);

    const source = detectSource(filePath);
    const topics = relPath.split(path.sep).slice(0, -1).join(' > ');

    docs.push({
      id: relPath,
      title,
      snippet,
      source,
      topics,
      color: sourceColor[source] || '#8892b0'
    });
  } catch (e) {}
});

const output = { docs, total: docs.length, generated: Date.now() };
fs.writeFileSync(path.join(__dirname, 'search-index.json'), JSON.stringify(output));
console.log(`Indexed ${docs.length} docs → search-index.json`);
