import test from 'node:test';
import assert from 'node:assert/strict';
import { districtWidth, fallingPose, worldLimit, zoneAt, zones } from './world.js';

test('adjacent districts share edges and stay inside the world',()=>{
  assert.equal(zones[1].x-zones[0].x,districtWidth);
  assert.equal(zones[2].z-zones[0].z,districtWidth);
  assert.equal(zoneAt(-.01,-20),zones[0]);
  assert.equal(zoneAt(0,-20),zones[1]);
  assert.equal(zoneAt(-20,0),zones[2]);
  assert.equal(zoneAt(worldLimit,worldLimit),zones[3]);
});

test('objects tip before dropping and tall objects must clear the ground',()=>{
  const start=fallingPose(.08,5,14,.08);
  assert.ok(start.angle>0);
  assert.equal(start.y,.08);
  assert.equal(start.done,false);
  assert.equal(fallingPose(.8,5,14,.08).done,false);
  const bottom=fallingPose(1.6,5,14,.08);
  assert.ok(bottom.y < -14);
  assert.equal(bottom.done,true);
});
