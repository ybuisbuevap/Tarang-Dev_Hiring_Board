// Alias map normalizes common variations before inserting tech tags.
// Longer aliases must be checked before shorter ones to avoid false positives
// (e.g. 'react native' must match before 'react').
// Keys are lowercase. Values are the canonical tag name stored in DB.

export const TAG_ALIASES = {
  // Compound terms first — order matters
  'react native':     'react-native',
  'next.js':          'next.js',
  'node.js':          'node.js',
  'express.js':       'express',
  'vue.js':           'vue',
  'nuxt.js':          'nuxt',
  'nest.js':          'nestjs',
  'tailwind css':     'tailwind',
  'tailwindcss':      'tailwind',
  'graphql':          'graphql',
  'postgresql':       'postgresql',
  'mongo db':         'mongodb',

  // Short aliases after compound terms
  'js':               'javascript',
  'ts':               'typescript',
  'py':               'python',
  'node':             'node.js',
  'next':             'next.js',
  'react':            'react',
  'vue':              'vue',
  'angular':          'angular',
  'svelte':           'svelte',
  'express':          'express',
  'nestjs':           'nestjs',
  'postgres':         'postgresql',
  'mongo':            'mongodb',
  'mysql':            'mysql',
  'redis':            'redis',
  'docker':           'docker',
  'kubernetes':       'kubernetes',
  'k8s':              'kubernetes',
  'aws':              'aws',
  'gcp':              'gcp',
  'azure':            'azure',
  'ci/cd':            'ci/cd',
  'github actions':   'github-actions',
  'terraform':        'terraform',
  'go':               'go',
  'golang':           'go',
  'rust':             'rust',
  'java':             'java',
  'spring':           'spring',
  'django':           'django',
  'flask':            'flask',
  'fastapi':          'fastapi',
  'rails':            'ruby-on-rails',
  'ruby on rails':    'ruby-on-rails',
  'ruby':             'ruby',
  'php':              'php',
  'laravel':          'laravel',
  'c#':               'c#',
  '.net':             '.net',
  'dotnet':           '.net',
  'swift':            'swift',
  'kotlin':           'kotlin',
  'flutter':          'flutter',
  'dart':             'dart',
  'solidity':         'solidity',
  'elasticsearch':    'elasticsearch',
  'kafka':            'kafka',
  'rabbitmq':         'rabbitmq',
  'graphql':          'graphql',
  'rest':             'rest-api',
  'rest api':         'rest-api',
  'tailwind':         'tailwind',
  'prisma':           'prisma',
  'typeorm':          'typeorm',
};

// Extract and normalize tech tags from a job description string.
// Checks longer aliases first to avoid partial matches.
export function extractTechTags(text) {
  if (!text) return [];

  const lower = text.toLowerCase();
  const found = new Set();

  // Sort by key length descending — longer phrases checked first
  const entries = Object.entries(TAG_ALIASES).sort(
    ([a], [b]) => b.length - a.length
  );

  for (const [alias, canonical] of entries) {
    if (lower.includes(alias)) {
      found.add(canonical);
    }
  }

  return [...found];
}
