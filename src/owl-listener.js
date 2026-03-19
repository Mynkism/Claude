'use strict';

/**
 * OWLListener - Observer With Listener plugin
 *
 * Provides a structured event listener system that can be used as a plugin
 * in any application. Supports typed events, wildcard subscriptions,
 * one-time listeners, and listener priority ordering.
 */
class OWLListener {
  constructor(options = {}) {
    this._listeners = new Map();
    this._maxListeners = options.maxListeners || 100;
    this._wildcardChar = options.wildcardChar || '*';
  }

  /**
   * Register a listener for a given event.
   * @param {string} event - Event name (supports wildcard '*')
   * @param {Function} listener - Callback function
   * @param {object} [options] - Options: { once, priority }
   * @returns {Function} Unsubscribe function
   */
  on(event, listener, options = {}) {
    if (typeof event !== 'string' || !event) {
      throw new TypeError('Event name must be a non-empty string');
    }
    if (typeof listener !== 'function') {
      throw new TypeError('Listener must be a function');
    }

    if (!this._listeners.has(event)) {
      this._listeners.set(event, []);
    }

    const bucket = this._listeners.get(event);

    if (bucket.length >= this._maxListeners) {
      console.warn(
        `OWLListener: max listeners (${this._maxListeners}) reached for event "${event}"`
      );
    }

    const entry = {
      listener,
      once: options.once === true,
      priority: typeof options.priority === 'number' ? options.priority : 0,
    };

    bucket.push(entry);
    // Higher priority fires first
    bucket.sort((a, b) => b.priority - a.priority);

    // Return an unsubscribe function
    return () => this.off(event, listener);
  }

  /**
   * Register a one-time listener that auto-removes after first invocation.
   * @param {string} event
   * @param {Function} listener
   * @param {object} [options]
   * @returns {Function} Unsubscribe function
   */
  once(event, listener, options = {}) {
    return this.on(event, listener, { ...options, once: true });
  }

  /**
   * Remove a specific listener from an event.
   * @param {string} event
   * @param {Function} listener
   */
  off(event, listener) {
    if (!this._listeners.has(event)) return;

    const bucket = this._listeners.get(event);
    const idx = bucket.findIndex((e) => e.listener === listener);
    if (idx !== -1) {
      bucket.splice(idx, 1);
    }

    if (bucket.length === 0) {
      this._listeners.delete(event);
    }
  }

  /**
   * Remove all listeners for a given event, or all events if none specified.
   * @param {string} [event]
   */
  removeAllListeners(event) {
    if (event !== undefined) {
      this._listeners.delete(event);
    } else {
      this._listeners.clear();
    }
  }

  /**
   * Emit an event, invoking all matching listeners (including wildcards).
   * @param {string} event
   * @param {...*} args - Arguments passed to each listener
   * @returns {boolean} true if any listeners were called
   */
  emit(event, ...args) {
    if (typeof event !== 'string' || !event) {
      throw new TypeError('Event name must be a non-empty string');
    }

    let called = false;

    // Collect matching buckets: exact match + wildcard
    const keys = [event];
    if (event !== this._wildcardChar) {
      keys.push(this._wildcardChar);
    }

    for (const key of keys) {
      if (!this._listeners.has(key)) continue;

      const bucket = this._listeners.get(key);
      // Snapshot so that once-removals don't affect iteration
      const entries = bucket.slice();

      for (const entry of entries) {
        entry.listener(...args);
        called = true;

        if (entry.once) {
          this.off(key, entry.listener);
        }
      }
    }

    return called;
  }

  /**
   * Return the list of registered listener functions for an event.
   * @param {string} event
   * @returns {Function[]}
   */
  listeners(event) {
    if (!this._listeners.has(event)) return [];
    return this._listeners.get(event).map((e) => e.listener);
  }

  /**
   * Return the count of listeners for an event.
   * @param {string} event
   * @returns {number}
   */
  listenerCount(event) {
    return this._listeners.has(event) ? this._listeners.get(event).length : 0;
  }

  /**
   * Return all event names that have active listeners.
   * @returns {string[]}
   */
  eventNames() {
    return Array.from(this._listeners.keys());
  }
}

module.exports = OWLListener;
