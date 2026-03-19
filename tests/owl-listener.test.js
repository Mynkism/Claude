'use strict';

const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { createOWLListener, OWLListener } = require('../src/index');

describe('OWLListener - factory', () => {
  it('createOWLListener returns an OWLListener instance', () => {
    const owl = createOWLListener();
    assert.ok(owl instanceof OWLListener);
  });

  it('accepts options', () => {
    const owl = createOWLListener({ maxListeners: 5, wildcardChar: '#' });
    assert.ok(owl instanceof OWLListener);
  });
});

describe('OWLListener - on / off / emit', () => {
  let owl;

  beforeEach(() => {
    owl = createOWLListener();
  });

  it('calls a registered listener when event is emitted', () => {
    let called = false;
    owl.on('test', () => { called = true; });
    owl.emit('test');
    assert.equal(called, true);
  });

  it('passes arguments to listener', () => {
    let received;
    owl.on('data', (val) => { received = val; });
    owl.emit('data', 42);
    assert.equal(received, 42);
  });

  it('passes multiple arguments to listener', () => {
    let args;
    owl.on('multi', (...a) => { args = a; });
    owl.emit('multi', 1, 2, 3);
    assert.deepEqual(args, [1, 2, 3]);
  });

  it('returns true from emit when listeners exist', () => {
    owl.on('e', () => {});
    assert.equal(owl.emit('e'), true);
  });

  it('returns false from emit when no listeners exist', () => {
    assert.equal(owl.emit('noop'), false);
  });

  it('supports multiple listeners for the same event', () => {
    const results = [];
    owl.on('ev', () => results.push(1));
    owl.on('ev', () => results.push(2));
    owl.emit('ev');
    assert.deepEqual(results, [1, 2]);
  });

  it('removes a listener with off()', () => {
    let count = 0;
    const listener = () => { count++; };
    owl.on('ev', listener);
    owl.emit('ev');
    owl.off('ev', listener);
    owl.emit('ev');
    assert.equal(count, 1);
  });

  it('on() returns an unsubscribe function', () => {
    let count = 0;
    const unsub = owl.on('ev', () => { count++; });
    owl.emit('ev');
    unsub();
    owl.emit('ev');
    assert.equal(count, 1);
  });

  it('off() is a no-op for unknown events', () => {
    assert.doesNotThrow(() => owl.off('nonexistent', () => {}));
  });

  it('throws if event name is not a string', () => {
    assert.throws(() => owl.on(42, () => {}), TypeError);
  });

  it('throws if listener is not a function', () => {
    assert.throws(() => owl.on('ev', 'not-a-function'), TypeError);
  });

  it('throws on emit if event name is invalid', () => {
    assert.throws(() => owl.emit(''), TypeError);
  });
});

describe('OWLListener - once()', () => {
  let owl;

  beforeEach(() => {
    owl = createOWLListener();
  });

  it('fires exactly once then removes itself', () => {
    let count = 0;
    owl.once('ev', () => { count++; });
    owl.emit('ev');
    owl.emit('ev');
    assert.equal(count, 1);
  });

  it('once() unsubscribe function works before first emit', () => {
    let count = 0;
    const unsub = owl.once('ev', () => { count++; });
    unsub();
    owl.emit('ev');
    assert.equal(count, 0);
  });
});

describe('OWLListener - priority', () => {
  let owl;

  beforeEach(() => {
    owl = createOWLListener();
  });

  it('fires higher priority listeners first', () => {
    const order = [];
    owl.on('ev', () => order.push('low'), { priority: 0 });
    owl.on('ev', () => order.push('high'), { priority: 10 });
    owl.on('ev', () => order.push('mid'), { priority: 5 });
    owl.emit('ev');
    assert.deepEqual(order, ['high', 'mid', 'low']);
  });
});

describe('OWLListener - wildcard', () => {
  let owl;

  beforeEach(() => {
    owl = createOWLListener();
  });

  it('wildcard listener catches all events', () => {
    const events = [];
    owl.on('*', (val) => events.push(val));
    owl.emit('a', 1);
    owl.emit('b', 2);
    assert.deepEqual(events, [1, 2]);
  });

  it('wildcard and specific listeners both fire', () => {
    const log = [];
    owl.on('*', () => log.push('wildcard'));
    owl.on('ev', () => log.push('specific'));
    owl.emit('ev');
    assert.deepEqual(log, ['specific', 'wildcard']);
  });

  it('supports a custom wildcard character', () => {
    const owl2 = createOWLListener({ wildcardChar: '#' });
    let fired = false;
    owl2.on('#', () => { fired = true; });
    owl2.emit('anything');
    assert.equal(fired, true);
  });
});

describe('OWLListener - introspection', () => {
  let owl;

  beforeEach(() => {
    owl = createOWLListener();
  });

  it('listeners() returns registered listener functions', () => {
    const fn = () => {};
    owl.on('ev', fn);
    assert.deepEqual(owl.listeners('ev'), [fn]);
  });

  it('listeners() returns empty array for unknown event', () => {
    assert.deepEqual(owl.listeners('none'), []);
  });

  it('listenerCount() returns correct count', () => {
    owl.on('ev', () => {});
    owl.on('ev', () => {});
    assert.equal(owl.listenerCount('ev'), 2);
  });

  it('listenerCount() returns 0 for unknown event', () => {
    assert.equal(owl.listenerCount('none'), 0);
  });

  it('eventNames() returns all registered event names', () => {
    owl.on('a', () => {});
    owl.on('b', () => {});
    const names = owl.eventNames();
    assert.ok(names.includes('a'));
    assert.ok(names.includes('b'));
  });

  it('removeAllListeners(event) removes only that event', () => {
    owl.on('a', () => {});
    owl.on('b', () => {});
    owl.removeAllListeners('a');
    assert.equal(owl.listenerCount('a'), 0);
    assert.equal(owl.listenerCount('b'), 1);
  });

  it('removeAllListeners() removes every event', () => {
    owl.on('a', () => {});
    owl.on('b', () => {});
    owl.removeAllListeners();
    assert.deepEqual(owl.eventNames(), []);
  });
});
