'use strict';

const OWLListener = require('./owl-listener');

/**
 * OWL Listener Plugin
 *
 * Factory function that creates and returns a configured OWLListener instance.
 *
 * @param {object} [options]
 * @param {number} [options.maxListeners=100] - Max listeners per event before warning
 * @param {string} [options.wildcardChar='*']  - Character used for wildcard subscriptions
 * @returns {OWLListener}
 *
 * @example
 * const { createOWLListener } = require('owl-listener-plugin');
 *
 * const owl = createOWLListener();
 *
 * // Subscribe
 * const unsub = owl.on('data', (payload) => console.log('received:', payload));
 *
 * // One-time listener
 * owl.once('connect', () => console.log('connected!'));
 *
 * // Wildcard - catches every event
 * owl.on('*', (payload) => console.log('any event:', payload));
 *
 * // Emit
 * owl.emit('data', { value: 42 });
 *
 * // Unsubscribe
 * unsub();
 */
function createOWLListener(options) {
  return new OWLListener(options);
}

module.exports = { createOWLListener, OWLListener };
