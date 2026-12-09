import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { Observations } from '../src/core/observations.ts';
import { evaluatePolicy, type TechnicalFacts } from '../src/core/policy-engine.ts';

const ok: TechnicalFacts = { decodable: true, width: 1600, height: 1200 };
const photo: Observations = {
  content_type: 'property_exterior',
  property_relevance: 'high',
  is_collage: false,
  is_digital_screenshot: false,
  is_photo_of_screen: false,
  has_promotional_layout: false,
  text_overlay: 'none',
  has_watermark_or_logo: false,
  has_contact_info: false,
  people_dominant: false,
  moderation: 'safe',
  ai_generated_evidence: 'none',
  quality: 'ok',
  uncertain: false,
  evidence: [],
};
const with_ = (o: Partial<Observations>): Observations => ({ ...photo, ...o });

describe('evaluatePolicy: failures are never approvals', () => {
  it('no observations (provider failed) → NEEDS_REVIEW', () => {
    assert.equal(evaluatePolicy(ok, null).decision, 'NEEDS_REVIEW');
  });
  it('undecodable file → REJECT IMG_UNREADABLE, before any model output is read', () => {
    const r = evaluatePolicy({ decodable: false, width: 0, height: 0 }, photo);
    assert.equal(r.decision, 'REJECT');
    assert.equal(r.reason, 'IMG_UNREADABLE');
  });
  it('model says uncertain → NEEDS_REVIEW', () => {
    assert.equal(evaluatePolicy(ok, with_({ uncertain: true })).decision, 'NEEDS_REVIEW');
  });
});

describe('evaluatePolicy: rejections by primary purpose', () => {
  const cases: [string, Partial<Observations>, string][] = [
    ['collage', { is_collage: true }, 'IMG_COLLAGE'],
    ['poster with a real photo', { has_promotional_layout: true, text_overlay: 'large' }, 'IMG_PROMOTIONAL'],
    ['digital screenshot', { is_digital_screenshot: true }, 'IMG_SCREENSHOT'],
    ['logo only', { content_type: 'logo_only', property_relevance: 'none' }, 'IMG_LOGO_ONLY'],
    ['unrelated', { content_type: 'unrelated', property_relevance: 'none' }, 'IMG_NOT_REAL_ESTATE'],
    ['blank', { content_type: 'blank_or_solid' }, 'IMG_NOT_REAL_ESTATE'],
    ['unsafe', { moderation: 'unsafe' }, 'IMG_INAPPROPRIATE'],
  ];
  for (const [name, obs, reason] of cases) {
    it(`${name} → REJECT ${reason}`, () => {
      const r = evaluatePolicy(ok, with_(obs));
      assert.equal(r.decision, 'REJECT');
      assert.equal(r.reason, reason);
    });
  }
});

describe('evaluatePolicy: never reject solely for text, logos, AI or screens (policy §4)', () => {
  const accepted: [string, Partial<Observations>][] = [
    ['large watermark and logo', { has_watermark_or_logo: true, text_overlay: 'large' }],
    ['phone number overlay', { has_contact_info: true, text_overlay: 'small' }],
    ['floor plan full of text', { content_type: 'floor_plan', text_overlay: 'large' }],
    ['camera photo of a screen', { is_photo_of_screen: true }],
    ['strong AI evidence on a photo', { ai_generated_evidence: 'strong' }],
    ['render', { content_type: 'architectural_render', ai_generated_evidence: 'strong' }],
    ['empty land plot', { content_type: 'land_plot' }],
  ];
  for (const [name, obs] of accepted) {
    it(`${name} → ACCEPT`, () => assert.equal(evaluatePolicy(ok, with_(obs)).decision, 'ACCEPT'));
  }
  it('a render is accepted with a disclosure flag', () => {
    assert.deepEqual(evaluatePolicy(ok, with_({ content_type: 'architectural_render' })).flags, ['DISCLOSURE_REQUIRED']);
  });
  it('an AI hint on a photo only asks the owner, it never rejects', () => {
    const r = evaluatePolicy(ok, with_({ ai_generated_evidence: 'strong' }));
    assert.equal(r.decision, 'ACCEPT');
    assert.deepEqual(r.flags, ['ASK_OWNER_AI_DISCLOSURE']);
  });
});

describe('evaluatePolicy: duplicates are a flag, never a rejection', () => {
  it('a perceptual-hash match keeps the decision the image would get anyway', () => {
    const dup = { ...ok, duplicateOf: 'img-1' };
    assert.equal(evaluatePolicy(dup, photo).decision, 'ACCEPT');
    assert.ok(evaluatePolicy(dup, photo).flags.includes('POSSIBLE_DUPLICATE'));
    assert.equal(evaluatePolicy(dup, with_({ is_collage: true })).reason, 'IMG_COLLAGE');
  });
});

describe('evaluatePolicy: owner-pending rules go to review, never guessed', () => {
  const pending: [string, Partial<Observations>, TechnicalFacts, string][] = [
    ['map', { content_type: 'map_or_satellite', property_relevance: 'partial' }, ok, 'NC-07'],
    ['document', { content_type: 'document' }, ok, 'NC-08'],
    ['people', { people_dominant: true }, ok, 'NC-06'],
    ['dominant promo text without a designed layout', { text_overlay: 'dominant' }, ok, 'NC-02'],
    ['blurry', { quality: 'blurry' }, ok, 'NC-04'],
    ['low resolution', {}, { decodable: true, width: 320, height: 240 }, 'NC-03'],
    ['mild moderation', { moderation: 'mild' }, ok, 'MOD-MILD'],
  ];
  for (const [name, obs, tech, rule] of pending) {
    it(`${name} → NEEDS_REVIEW (${rule})`, () => {
      const r = evaluatePolicy(tech, with_(obs));
      assert.equal(r.decision, 'NEEDS_REVIEW');
      assert.equal(r.pendingRule, rule);
    });
  }
  it('partial relevance → NEEDS_REVIEW', () => {
    assert.equal(evaluatePolicy(ok, with_({ property_relevance: 'partial' })).decision, 'NEEDS_REVIEW');
  });
});
