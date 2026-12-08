// Offline/read-only regression checks. No website writes, network or indexing.
// Optional: --compare-head verifies visible bodies against the current Git HEAD.
// Optional: --managed-robots <file> tests a saved Cloudflare-managed prefix.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const profile = require('./business-profile.cjs');
const {synchronizeBusinessSchema} = require('./sync-business-schema.cjs');
const root = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const normalize = text => text.replace(/\r\n/g, '\n');
const typeIs = (node, type) => [].concat(node?.['@type'] || []).includes(type);
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
let assertions = 0;
function test(label, run) {
  try { run(); assertions++; }
  catch (error) { error.message = `${label}: ${error.message}`; throw error; }
}
function nodes(value) {
  if (!value || typeof value !== 'object') return [];
  return [value, ...Object.values(value).flatMap(nodes)];
}
function jsonLd(html) {
  return [...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/g)]
    .map(match => JSON.parse(match[1]));
}
function hasNibIdentifier(node) {
  return [].concat(node.identifier || []).some(value =>
    typeIs(value, 'PropertyValue') && value.name === 'NIB' && value.value === profile.nib);
}

test('Business profile uses the established reference and office hours', () => {
  assert.equal(profile.id, 'https://broswisata.id/#localbusiness');
  assert.equal(profile.legalName, 'PT BROS INTI WISATA');
  assert.equal(profile.nib, '2502250049355');
  assert.deepEqual(profile.openingHoursSpecification, [{
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    opens: '09:00', closes: '18:00',
  }]);
  assert.match(read('id/bros-wisata-contact.html'), /Minggu\s+tutup/i);
  assert.equal(profile.geo, undefined, 'Do not choose an unverified map pin');
});

const files = ['id', 'en', 'ms'].flatMap(lang => [
  'index', 'bros-wisata-homepage', 'bros-wisata-car-rental',
  lang === 'en' ? 'destination-bukit-lawang-tangkahan' : 'destinasi-bukit-lawang-tangkahan',
  'privacy-policy', 'terms-of-service',
].map(slug => `${lang}/${slug}.html`));
for (const file of files) {
  test(file, () => {
    const html = read(file);
    const blocks = jsonLd(html);
    const businesses = blocks.filter(node => ['TravelAgency', 'LocalBusiness', 'AutoRental'].some(type => typeIs(node, type)));
    assert.equal(businesses.length, 1, 'Exactly one primary business entity is expected');
    const business = businesses[0];
    assert.equal(business.geo, undefined);
    assert.deepEqual(business.openingHoursSpecification, profile.openingHoursSpecification);
    if (file.includes('car-rental')) {
      assert(typeIs(business, 'AutoRental'), 'Keep the rental-specific entity');
      assert.equal(business.provider?.['@id'], profile.id);
      assert(hasNibIdentifier(business.provider), 'Rental provider must retain its labeled NIB');
    } else {
      assert(typeIs(business, 'TravelAgency'));
      assert.equal(business['@id'], profile.id);
      assert.equal(business.legalName, profile.legalName);
      assert(hasNibIdentifier(business), 'Agency must retain its labeled NIB');
    }
    for (const node of blocks.flatMap(nodes)) {
      assert.notEqual(node.vatID, profile.nib, 'NIB is not a VAT identifier');
      for (const key of ['provider', 'worksFor']) {
        const id = node[key]?.['@id'];
        if (id?.includes('#localbusiness')) assert.equal(id, profile.id);
      }
    }
    assert.equal(synchronizeBusinessSchema(html), html, 'Business schema must already be synchronized');
    if (args.includes('--compare-head')) {
      const prior = execFileSync('git', ['show', `HEAD:${file}`], {cwd: root, encoding: 'utf8'});
      const body = text => normalize(text).slice(normalize(text).indexOf('<body'));
      assert(html.includes('<body') && prior.includes('<body'));
      assert.equal(body(html), body(prior), 'Business-schema edits must preserve visible bodies');
    }
  });
}

// Focused REP rule evaluator for the ASCII paths/product tokens in these tests.
// This is not a complete robots.txt validator or crawler-permission guarantee.
function groups(text) {
  const result = [];
  let group, hasRule = false;
  for (let line of text.split(/\r?\n/)) {
    line = line.replace(/#.*/, '').trim();
    const separator = line.indexOf(':');
    if (separator < 0) continue;
    const field = line.slice(0, separator).trim().toLowerCase();
    const value = line.slice(separator + 1).trim();
    if (field === 'user-agent') {
      if (!group || hasRule) {
        group = {agents: [], rules: []}; result.push(group); hasRule = false;
      }
      group.agents.push(value.toLowerCase());
    } else if (group && ['allow', 'disallow'].includes(field)) {
      group.rules.push({allow: field === 'allow', path: value}); hasRule = true;
    }
  }
  return result;
}
function allowed(text, agent, urlPath) {
  const parsed = groups(text);
  const matches = parsed.flatMap(group => group.agents
    .filter(token => token !== '*' && agent.toLowerCase().includes(token))
    .map(token => ({group, specificity: token.length})));
  const longest = Math.max(0, ...matches.map(match => match.specificity));
  const selected = longest ? matches.filter(match => match.specificity === longest).map(match => match.group)
    : parsed.filter(group => group.agents.includes('*'));
  const rules = selected.flatMap(group => group.rules)
    .filter(rule => rule.path && urlPath.startsWith(rule.path))
    .sort((a, b) => b.path.length - a.path.length || Number(b.allow) - Number(a.allow));
  return rules[0]?.allow ?? true;
}
const searchBots = ['Googlebot', 'Googlebot-Image', 'Bingbot', 'OAI-SearchBot', 'ChatGPT-User',
  'PerplexityBot', 'Perplexity-User', 'Applebot', 'DuckDuckBot'];
const trainingBots = ['GPTBot', 'ClaudeBot', 'Claude-Web', 'anthropic-ai', 'Google-Extended',
  'Applebot-Extended', 'Bytespider', 'Amazonbot', 'CCBot', 'cohere-ai', 'Diffbot', 'Meta-ExternalAgent'];
const operationalPaths = ['/ops/', '/scripts/', '/src/', '/assets/pdf/internal/', '/tmp/',
  '/output/', '/outputs/', '/node_modules/', '/cdn-cgi/'];
function testRobots(label, text) {
  test(label, () => {
    for (const bot of searchBots) {
      for (const publicPath of ['/id/', '/en/indonesia-visa-d2', '/assets/hero-lake-toba-1280.webp',
        '/bros-wisata-logos/logo.svg', '/assets/pdf/wish-2026-katalog-bahasa-indonesia-final-20261031.pdf']) {
        assert(allowed(text, bot, publicPath), `${bot} must be allowed ${publicPath}`);
      }
      for (const prefix of operationalPaths) assert(!allowed(text, bot, `${prefix}test`), `${bot} must exclude ${prefix}`);
    }
    for (const bot of [...trainingBots, 'SemrushBot', 'AhrefsBot', 'MJ12bot', 'DotBot', 'PetalBot']) {
      assert(!allowed(text, bot, '/id/'), `${bot} must remain excluded`);
    }
  });
}
const robots = read('robots.txt');
testRobots('Source robots effective groups', robots);
const flag = args.indexOf('--managed-robots');
if (flag >= 0) assert(args[flag + 1], '--managed-robots requires a saved file path');
const managedPath = flag >= 0 ? path.resolve(args[flag + 1])
  : path.join(root, 'output/seo/seo-audit-20261208/live-robots.txt');
if (fs.existsSync(managedPath)) {
  const saved = fs.readFileSync(managedPath, 'utf8');
  const marker = saved.match(/# END Cloudflare Managed Content/i);
  assert(marker, 'Saved managed robots file must contain its Cloudflare end marker');
  testRobots('Saved Cloudflare-managed prefix + source robots', saved.slice(0, marker.index) + '\n' + robots);
} else if (flag >= 0) {
  throw new Error(`Saved managed robots file not found: ${managedPath}`);
} else {
  console.log('SKIP optional saved Cloudflare prefix check (no local audit fixture).');
}
test('Operational response headers retain noindex protection', () => {
  const headers = read('_headers');
  for (const route of ['/ops/*', '/scripts/*', '/src/*', '/assets/pdf/internal/*', '/tmp/*', '/output/*', '/outputs/*']) {
    const escaped = route.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    assert.match(headers, new RegExp(`^${escaped}\\r?\\n[ \\t]+X-Robots-Tag: noindex, nofollow, noarchive`, 'm'));
  }
});
console.log(`Business SEO regression PASS: ${assertions} checks, ${files.length} schema pages${args.includes('--compare-head') ? ', visible bodies preserved against HEAD' : ''}.`);
