import test from 'node:test';
import assert from 'node:assert/strict';
import {districtAt, radiusFor, caught, rng} from '../rules.js';
test('the radius grows enough to consume successive classes', () => {
  assert.equal(caught(0,radiusFor(0),.8),true);
  assert.equal(caught(0,radiusFor(0),2.28),false);
  assert.equal(caught(0,radiusFor(100),2.28),true);
  assert.equal(caught(0,radiusFor(100),6.6),false);
  assert.equal(caught(0,radiusFor(650),6.6),true);
  assert.equal(caught(7,radiusFor(100),.7),false);
});
test('city themes rotate while layout seeds keep changing', () => {
  assert.notEqual(districtAt(1),districtAt(2));
  assert.equal(districtAt(1),districtAt(5));
  assert.notEqual(rng(73427)(),rng(5*73427)());
  assert.ok(districtAt(100001).name);
});
