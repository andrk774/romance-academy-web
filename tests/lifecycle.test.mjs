import test from 'node:test';
import assert from 'node:assert/strict';
import '../dist/lifecycle.js';
test('minigame clock excludes hidden time and removes its listener on disposal', () => {
  const doc=new EventTarget(); doc.hidden=false; let time=10;
  const clock=PageLifecycle.clock(doc,()=>time);
  time=30; assert.equal(clock.now(),30);
  doc.hidden=true;doc.dispatchEvent(new Event('visibilitychange'));
  time=60030;assert.equal(clock.now(),30);
  doc.hidden=false;doc.dispatchEvent(new Event('visibilitychange'));
  time=60040;assert.equal(clock.now(),40);
  clock.close();doc.hidden=true;doc.dispatchEvent(new Event('visibilitychange'));
  time=60050;assert.equal(clock.now(),50);
});
