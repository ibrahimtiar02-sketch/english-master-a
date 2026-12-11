import test from 'node:test';
import assert from 'node:assert/strict';
import { buildLevelCurriculum, LEVELS, routeForStudyArea } from './curriculum.ts';

test('buildLevelCurriculum creates 5 ordered units for every CEFR level', () => {
  for (const level of LEVELS) {
    const res = buildLevelCurriculum(level, new Set(), new Set(), new Set());
    assert.equal(res.units.length, 5);
    assert.deepEqual(
      res.units.map((u) => u.step),
      [1, 2, 3, 4, 5],
    );
    assert.ok(res.units[0].totalItems >= 150);
    assert.ok(res.units[1].totalItems >= 1);
    assert.ok(res.units[2].totalItems >= 1);
    assert.equal(res.completionPercent, 0);
  }
});

test('routeForStudyArea maps every study area to a valid route', () => {
  assert.equal(routeForStudyArea('vocabulary'), '/vocabulary');
  assert.equal(routeForStudyArea('grammar'), '/grammar');
  assert.equal(routeForStudyArea('listening'), '/listening');
  assert.equal(routeForStudyArea('speaking'), '/(tabs)/speaking');
  assert.equal(routeForStudyArea('pronunciation'), '/(tabs)/speaking');
  assert.equal(routeForStudyArea('writing'), '/writing');
  assert.equal(routeForStudyArea('expressions'), '/expressions');
});
