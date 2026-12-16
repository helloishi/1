// Contract 2.0.0 (tests/contract/contract-2.0.0.json; this file keeps its 1.7.1 name): the header and the contract file, no browser. The owner's rule of
// 5 Nov 2026 (texts.js T.brandHead): the header reads "AI check 08 / <MMDD of the latest contract>", so it is derived
// here from the contract the fixture names (…-202612111640 → 1211). Build 55-44 replaced contract-1.6.0.test.js with
// this file (contract-1.6.0.json is gone, kept in backups/before-55-44_2026-11-29.tar.gz; the 1.6.0 text stays in
// ai-connect/ for reference), as build 55-41 had replaced contract-1.5.1.test.js. A newer contract file in ai-connect/ is reported
// with a diagnostic and does not fail the suite: it starts a new package, it does not break this build.
// FRONT_DIR points the header check at another copy, as in texts.test.js.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { contract, ROOT } from '../contract/check.js';

const FRONT = process.env.FRONT_DIR
  ? pathToFileURL(path.resolve(process.env.FRONT_DIR) + path.sep)
  : new URL('../../ai-connect/', import.meta.url);
const { T } = await import(new URL('texts.js', FRONT).href);

// "zeroeight-api-air-v1-contract-1.7.1-202611301500" -> { version: [1, 7, 1], stamp: '202611301500' }; since 2.0.0 the
// files are named "ai-connect-api-v2-contract-2.0.0-202612111640" (the API base /api/air/v1 became /api/v2).
const CONTRACT_NAME = /^(?:zeroeight-api-air-v1|ai-connect-api-v2)-contract-(\d+)\.(\d+)\.(\d+)-(\d{12})(?:\.txt)?$/;
const parse = (name) => {
  const m = name.match(CONTRACT_NAME);
  return m ? { name, version: m.slice(1, 4).map(Number), stamp: m[4] } : null;
};
const newer = (a, b) => {
  for (let i = 0; i < 3; i++) if (a.version[i] !== b.version[i]) return a.version[i] > b.version[i];
  return a.stamp > b.stamp;
};

describe('contract 2.0.0: the header and the contract file', () => {
  // Since the build to contract 2.0.0 the fixture is tests/contract/contract-2.0.0.json (contract-1.7.1.json became it);
  // the file name of this test stays (lead's decision). The older texts stay in ai-connect/ for reference.
  test('the fixture names the 2.0.0 contract file, which is in ai-connect/ (the 1.8.1, 1.7.1, 1.7.0, 1.6.0, 1.5.1 and 1.5.0 ones stay there for reference; one fixture)', () => {
    const own = parse(contract.contract);
    assert.deepEqual(own, { name: 'ai-connect-api-v2-contract-2.0.0-202612111640', version: [2, 0, 0], stamp: '202612111640' });
    assert.equal(contract.source, `ai-connect/${contract.contract}.txt`);
    assert.ok(fs.existsSync(path.join(ROOT, contract.source)), contract.source);
    assert.ok(fs.existsSync(path.join(ROOT, 'ai-connect', 'zeroeight-api-air-v1-contract-1.8.1-202612032100.txt')), 'the 1.8.1 text is kept');
    assert.ok(fs.existsSync(path.join(ROOT, 'ai-connect', 'zeroeight-api-air-v1-contract-1.7.1-202611301500.txt')), 'the 1.7.1 text is kept');
    assert.ok(fs.existsSync(path.join(ROOT, 'ai-connect', ['zeroeight-api-air-v1-contract-1.7.0', '202611231000.txt'].join('-'))), 'the 1.7.0 text is kept');
    assert.ok(fs.existsSync(path.join(ROOT, 'ai-connect', 'zeroeight-api-air-v1-contract-1.6.0-202611172100.txt')), 'the 1.6.0 text is kept');
    assert.ok(fs.existsSync(path.join(ROOT, 'ai-connect', 'zeroeight-api-air-v1-contract-1.5.1-202611131200.txt')), 'the 1.5.1 text is kept');
    assert.ok(fs.existsSync(path.join(ROOT, 'ai-connect', 'zeroeight-api-air-v1-contract-1.5.0-202611102055.txt')), 'the 1.5.0 text is kept');
    assert.deepEqual(fs.readdirSync(path.join(ROOT, 'tests', 'contract')).filter((f) => f.endsWith('.json')), ['contract-2.0.0.json'], 'one fixture');
  });

  test('line 1 of the fixture\'s (2.0.0) text names the file, without the 1.6.0 typo "ДрВерсия" (the version comes from its name)', () => {
    const first = fs.readFileSync(path.join(ROOT, contract.source), 'utf8').split('\n')[0];
    assert.equal(first, `Версия контракта: ${contract.contract}.txt`);
    const old = fs.readFileSync(path.join(ROOT, 'ai-connect', 'zeroeight-api-air-v1-contract-1.6.0-202611172100.txt'), 'utf8').split('\n')[0];
    assert.ok(old.startsWith('ДрВерсия'), 'the 1.6.0 file is kept as it was');
  });

  // 55-52 built to contract 1.8.1-202612032100 (header 1203); the build to contract 2.0.0-202612111640 moves the header
  // on to 1211 (owner's rule of 5 Nov 2026: "AI check 08 / <MMDD>" of the contract the build follows).
  test('T.brandHead is "AI check 08 / <MMDD>" of the contract the build follows (2.0.0-202612111640): "AI check 08 / 1211"', () => {
    const latest = parse('ai-connect-api-v2-contract-2.0.0-202612111640');
    assert.deepEqual(latest, { name: 'ai-connect-api-v2-contract-2.0.0-202612111640', version: [2, 0, 0], stamp: '202612111640' });
    assert.ok(fs.existsSync(path.join(ROOT, 'ai-connect', `${latest.name}.txt`)), 'the 2.0.0 text is in ai-connect/');
    assert.equal(T.brandHead, `AI check 08 / ${latest.stamp.slice(4, 8)}`);
    assert.equal(T.brandHead, 'AI check 08 / 1211');
  });

  test('no newer contract file in ai-connect/ than the fixture\'s (a newer one is a diagnostic, not a failure)', (t) => {
    const own = parse(contract.contract);
    const files = fs.readdirSync(path.join(ROOT, 'ai-connect')).map(parse).filter(Boolean);
    assert.ok(files.some((f) => f.name === `${contract.contract}.txt`), 'the fixture\'s contract is among them');
    const later = files.filter((f) => newer(f, own)).map((f) => f.name);
    if (later.length) t.diagnostic(`newer contract file(s) in ai-connect/: ${later.join(', ')} — the fixture and T.brandHead still follow ${contract.contract}`);
    t.diagnostic(`contract files in ai-connect/: ${files.map((f) => f.name).join(', ')}`);
  });
});
