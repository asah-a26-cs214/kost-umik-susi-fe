import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addCalendarMonthsIso,
  availableFromLongText,
  availableFromShortText,
  effectiveAvailableFrom,
  isAvailableFromOverdue,
  validateAvailableFromInput,
} from './availableFrom.js';

test('availableFromShortText and availableFromLongText format Indonesian dates', () => {
  assert.equal(availableFromShortText('2027-01-12'), 'Tersedia mulai 12 Jan 2027');
  assert.equal(availableFromLongText('2027-01-12'), 'Tersedia mulai 12 Januari 2027');
  assert.equal(availableFromShortText('invalid'), null);
});

test('effectiveAvailableFrom hides past or non-occupied dates', () => {
  const now = new Date('2026-12-16T05:00:00Z');
  assert.equal(effectiveAvailableFrom('2026-12-20', 'occupied', now), '2026-12-20');
  assert.equal(effectiveAvailableFrom('2026-12-15', 'occupied', now), null);
  assert.equal(effectiveAvailableFrom('2026-12-20', 'available', now), null);
  assert.equal(isAvailableFromOverdue('2026-12-15', 'occupied', now), true);
  assert.equal(isAvailableFromOverdue('2026-12-16', 'occupied', now), false);
});

test('validateAvailableFromInput enforces occupied-only and 6-month WIB range', () => {
  const now = new Date('2026-12-16T05:00:00Z');
  assert.equal(addCalendarMonthsIso('2026-12-16', 6), '2027-06-16');
  assert.equal(validateAvailableFromInput('2027-01-12', 'available', now).ok, false);
  assert.equal(validateAvailableFromInput('2026-12-15', 'occupied', now).ok, false);
  assert.equal(validateAvailableFromInput('2027-06-17', 'occupied', now).ok, false);
  assert.deepEqual(validateAvailableFromInput('2027-01-12', 'occupied', now), {
    ok: true,
    value: '2027-01-12',
  });
});
