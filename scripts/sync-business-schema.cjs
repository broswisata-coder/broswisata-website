const fs = require('node:fs');
const path = require('node:path');
const profile = require('./business-profile.cjs');
const root = path.resolve(__dirname, '..');
const checkOnly = process.argv.includes('--check');
const scriptPattern = /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/g;

function hasType(node, type) {
  return node && (Array.isArray(node['@type']) ? node['@type'].includes(type) : node['@type'] === type);
}

function isBros(node) {
  return node && typeof node === 'object' && /bros/i.test(node.name || '') &&
    (hasType(node, 'TravelAgency') || hasType(node, 'LocalBusiness') || hasType(node, 'AutoRental'));
}

function fixIdentifiers(node) {
  if (Array.isArray(node)) return node.map(fixIdentifiers);
  if (!node || typeof node !== 'object') return node;
  const result = Object.fromEntries(Object.entries(node).map(([key, value]) => [key, fixIdentifiers(value)]));
  if (result.vatID === profile.nib) {
    delete result.vatID;
    const nib = {'@type': 'PropertyValue', name: 'NIB', value: profile.nib};
    result.identifier = result.identifier ? [result.identifier, nib].flat() : nib;
  }
  return result;
}

function synchronizeBusinessSchema(html) {
  const blocks = [...html.matchAll(scriptPattern)].map(match => ({
    raw: match[0], body: match[1], start: match.index,
    value: JSON.parse(match[1]),
  }));
  const agency = blocks.find(block => isBros(block.value) && hasType(block.value, 'TravelAgency'));
  const duplicate = agency && blocks.find(block => isBros(block.value) && hasType(block.value, 'LocalBusiness'));
  const newline = html.includes('\r\n') ? '\r\n' : '\n';
  const replacements = [];
  for (const block of blocks) {
    if (block === duplicate) {
      replacements.push({...block, replacement: ''});
      continue;
    }
    let value = fixIdentifiers(block.value);
    if (isBros(value)) {
      delete value.geo;
      value.openingHoursSpecification = profile.openingHoursSpecification;
      if (hasType(value, 'TravelAgency')) {
        value['@id'] = profile.id;
        value.legalName = profile.legalName;
        if (duplicate) {
          value.sameAs = [...new Set([...(value.sameAs || []), ...(duplicate.value.sameAs || [])])];
          if (!value.hasOfferCatalog && duplicate.value.hasOfferCatalog) value.hasOfferCatalog = duplicate.value.hasOfferCatalog;
        }
      }
      if (hasType(value, 'AutoRental') && value.provider) value.provider['@id'] = profile.id;
    }
    if (JSON.stringify(value) !== JSON.stringify(block.value)) {
      const opening = block.raw.slice(0, block.raw.indexOf('>') + 1);
      replacements.push({...block, replacement: opening + newline + JSON.stringify(value, null, 2).replace(/\n/g, newline) + newline + '</script>'});
    }
  }
  let result = html;
  for (const block of replacements.sort((a, b) => b.start - a.start)) {
    result = result.slice(0, block.start) + block.replacement + result.slice(block.start + block.raw.length);
  }
  return result;
}

function main() {
  let changed = 0;
  for (const lang of ['id', 'en', 'ms']) {
    for (const name of fs.readdirSync(path.join(root, lang)).filter(name => name.endsWith('.html'))) {
      const file = path.join(root, lang, name);
      const original = fs.readFileSync(file, 'utf8');
      const updated = synchronizeBusinessSchema(original);
      if (updated !== original) {
        changed++;
        if (!checkOnly) fs.writeFileSync(file, updated, 'utf8');
        console.log(`${checkOnly ? 'OUT OF SYNC' : 'UPDATED'} ${lang}/${name}`);
      }
    }
  }
  if (checkOnly && changed) process.exitCode = 1;
  console.log(`Business schema ${checkOnly ? 'check' : 'sync'}: ${changed} ${checkOnly ? 'out of sync' : 'updated'} file(s).`);
}

if (require.main === module) main();
module.exports = {synchronizeBusinessSchema};
