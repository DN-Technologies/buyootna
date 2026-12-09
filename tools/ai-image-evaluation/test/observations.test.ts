import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  MAX_EVIDENCE_ITEMS,
  OBSERVATIONS_JSON_SCHEMA,
  validateObservations,
  type Observations,
} from '../src/core/observations.ts';

const valid: Observations = {
  content_type: 'floor_plan',
  property_relevance: 'high',
  is_collage: false,
  is_digital_screenshot: false,
  is_photo_of_screen: false,
  has_promotional_layout: false,
  text_overlay: 'large',
  has_watermark_or_logo: false,
  has_contact_info: false,
  people_dominant: false,
  moderation: 'safe',
  ai_generated_evidence: 'none',
  quality: 'ok',
  uncertain: false,
  evidence: ['room labels and dimensions'],
};

describe('validateObservations', () => {
  it('accepts a complete, valid answer', () => {
    const r = validateObservations(JSON.stringify(valid));
    assert.equal(r.ok, true);
  });

  it('reports invalid JSON (truncated output) as invalid_json', () => {
    const r = validateObservations('{"content_type": "floor_plan", ');
    assert.equal(r.ok, false);
    assert.equal(r.ok === false && r.kind, 'invalid_json');
  });

  it('reports a missing field', () => {
    const { quality: _omit, ...rest } = valid;
    const r = validateObservations(JSON.stringify(rest));
    assert.equal(r.ok === false && r.kind, 'schema_violation');
    assert.ok(r.ok === false && r.errors.includes('missing field: quality'));
  });

  it('refuses a value outside the enum (e.g. a model inventing "poster")', () => {
    const r = validateObservations(JSON.stringify({ ...valid, content_type: 'poster' }));
    assert.ok(r.ok === false && r.errors.some((e) => e.startsWith('invalid value for content_type')));
  });

  it('refuses a wrong type ("true" as a string)', () => {
    const r = validateObservations(JSON.stringify({ ...valid, is_collage: 'true' }));
    assert.ok(r.ok === false && r.errors.includes('is_collage must be boolean'));
  });

  it('refuses unknown fields such as a model-made "decision" or "confidence"', () => {
    const r = validateObservations(JSON.stringify({ ...valid, decision: 'ACCEPT', confidence: 0.97 }));
    assert.ok(r.ok === false && r.errors.includes('unknown field: decision'));
    assert.ok(r.ok === false && r.errors.includes('unknown field: confidence'));
  });

  it('enforces evidence limits the provider may ignore (maxLength is not enforced by Gemini)', () => {
    const tooMany = validateObservations(JSON.stringify({ ...valid, evidence: Array(MAX_EVIDENCE_ITEMS + 1).fill('x') }));
    const tooLong = validateObservations(JSON.stringify({ ...valid, evidence: ['x'.repeat(201)] }));
    assert.equal(tooMany.ok, false);
    assert.equal(tooLong.ok, false);
  });

  it('refuses non-object roots', () => {
    for (const text of ['[]', 'null', '"ACCEPT"', '42']) {
      assert.equal(validateObservations(text).ok, false, text);
    }
  });

  it('keeps the JSON Schema and the validator in step: every property is required', () => {
    assert.deepEqual(
      [...OBSERVATIONS_JSON_SCHEMA.required].sort(),
      Object.keys(OBSERVATIONS_JSON_SCHEMA.properties).sort(),
    );
    assert.deepEqual(Object.keys(valid).sort(), Object.keys(OBSERVATIONS_JSON_SCHEMA.properties).sort());
  });
});
