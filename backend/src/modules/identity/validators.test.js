import test from 'node:test';
import assert from 'node:assert/strict';
import { isUniversityEmail, isVerifiedUniversityUser } from './validators.js';

test('accepts university e-mail', () => {
  assert.equal(isUniversityEmail('a.student@example.edu', 'example.edu'), true);
});
test('rejects other domains and look-alikes', () => {
  assert.equal(isUniversityEmail('a@gmail.com', 'example.edu'), false);
  assert.equal(isUniversityEmail('a@evil-example.edu', 'example.edu'), false);
  assert.equal(isUniversityEmail('not-an-email', 'example.edu'), false);
});

test('accepts every domain of a comma-separated list, and only those', () => {
  const domains = 'sdu.edu.kz, stu.sdu.edu.kz';
  assert.equal(isUniversityEmail('230107019@stu.sdu.edu.kz', domains), true);
  assert.equal(isUniversityEmail('teacher@sdu.edu.kz', domains), true);
  assert.equal(isUniversityEmail('a@other.sdu.edu.kz', domains), false);
  assert.equal(isUniversityEmail('a@stu.sdu.edu.kz.evil.com', domains), false);
  assert.equal(isUniversityEmail('a@sdu.edu.kz', ''), false);
});

test('verified student on the student subdomain is accepted', () => {
  const user = { email: 'student@stu.sdu.edu.kz', email_confirmed_at: '2026-12-08T10:00:00Z' };
  assert.equal(isVerifiedUniversityUser(user, 'sdu.edu.kz,stu.sdu.edu.kz'), true);
  assert.equal(isVerifiedUniversityUser(user, 'sdu.edu.kz'), false);
});


test('accepts verified SDU student', () => {
  const user = {
    email: 'student@sdu.edu.kz',
    email_confirmed_at: '2026-11-08T10:00:00Z'
  };

  assert.equal(isVerifiedUniversityUser(user, 'sdu.edu.kz'), true);
});

test('rejects unverified SDU student', () => {
  const user = {
    email: 'student@sdu.edu.kz',
    email_confirmed_at: null
  };

  assert.equal(isVerifiedUniversityUser(user, 'sdu.edu.kz'), false);
});

test('rejects verified non-SDU user', () => {
  const user = {
    email: 'student@gmail.com',
    email_confirmed_at: '2026-11-08T10:00:00Z'
  };

  assert.equal(isVerifiedUniversityUser(user, 'sdu.edu.kz'), false);
});
