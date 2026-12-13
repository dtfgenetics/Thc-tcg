import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const root = new URL('../../../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root));
const baselineBytes = read('vendor/genesis-1.6/master.json');
const baseline = JSON.parse(baselineBytes);
const log = JSON.parse(read('catalog/environment-master-log.json'));
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
const key = (types) => [...types].sort().join('+');

test('master log preserves all Genesis Environment IDs, names and effects', () => {
  assert.equal(log.source.baseline_sha256, digest(baselineBytes));
  const original = log.cards.filter((x) => x.stage === 'existing_genesis_prototype');
  assert.equal(original.length, 28);
  for (const entry of baseline.environment_card_register) {
    const card = original.find((x) => x.id === entry.collector_id);
    assert.equal(card.name, entry.name);
    assert.equal(card.engine_id, entry.engine_id);
    assert.equal(card.effect_text, entry.effect_text);
    assert.deepEqual(card.eligible_type_ids, entry.eligible_type_ids);
    assert.deepEqual(card.type_bonuses, entry.type_bonuses);
  }
});

test('ten broad Environment drafts share +100/+100 per distinct type without adding runtime IDs', () => {
  const draft = log.cards.filter((x) => !x.engine_id);
  assert.equal(draft.length, 10);
  assert.equal(draft.filter((x) => x.format === 'triad' && x.eligible_type_ids.length === 3).length, 4);
  assert.equal(draft.filter((x) => x.format === 'quad' && x.eligible_type_ids.length === 4).length, 6);
  const types = new Map(baseline.environment_types.map((x) => [x.id, x]));
  for (const type of types.values()) {
    assert.equal(digest(read('vendor/genesis-1.6/' + type.emblem_asset)), type.sha256);
  }
  for (const card of draft) {
    assert.equal(card.stage, 'catalog_draft_not_engine_enabled');
    assert.equal(new Set(card.eligible_type_ids).size, card.eligible_type_ids.length);
    assert.deepEqual(Object.keys(card.type_bonuses), card.eligible_type_ids);
    assert.deepEqual(card.emblem_ids, card.eligible_type_ids.map((type) => types.get(type).emblem_id));
    for (const effect of Object.values(card.type_bonuses)) {
      assert.deepEqual(effect, { atk: 100, def: 100 });
    }
  }
});

test('coverage excludes unregistered concepts and uses unique type sets', () => {
  assert.equal(log.cards.length, 38);
  assert.equal(new Set(log.cards.map((x) => x.id)).size, 38);
  const sets = new Set(log.cards.map((x) => key(x.eligible_type_ids)));
  assert.equal(sets.size, 38);
  for (const [n, value] of Object.entries(log.audit.count_by_number_of_types)) {
    const total = ({ 1: 7, 2: 21, 3: 35, 4: 35 })[n];
    const recorded = log.cards.filter((x) => x.eligible_type_ids.length === Number(n)).length;
    assert.deepEqual(value, { logged: recorded, possible: total, unused: total - recorded });
  }
  assert.equal(log.audit.prioritize_art_for_existing_ids.length, 7);
  for (const concept of log.audit.recommended_optional_candidates) {
    assert.equal(sets.has(key(concept.eligible_type_ids)), false);
  }
});
