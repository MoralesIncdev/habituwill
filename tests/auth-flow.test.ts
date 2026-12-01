import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createRecoveryGrant,
  readRecoveryGrant,
  emailDestination,
  recoveryLifetime,
} from "../lib/auth-flow";
const origin = "https://antehabit-staging.vercel.app";
const secret = "synthetic-unit-test-key-with-at-least-32-characters";
const invite = "/join/0123456789abcdef0123456789abcdef";
test("email destinations retain same-origin invites and reject external or nested unsafe redirects", () => {
  assert.equal(emailDestination(invite, origin), invite);
  assert.equal(emailDestination(origin + invite, origin), invite);
  assert.equal(
    emailDestination(
      origin + "/auth/confirm?next=" + encodeURIComponent(invite),
      origin,
    ),
    invite,
  );
  for (const value of [
    "https://evil.example" + invite,
    "//evil.example",
    origin + "/auth/confirm?next=https://evil.example",
    origin + "/dashboard?next=https://evil.example",
    "javascript:alert(1)",
  ])
    assert.equal(emailDestination(value, origin), "/dashboard");
});
test("recovery grants expire and bind to the verified user and session", () => {
  const now = 1700000000000;
  const grant = createRecoveryGrant("user-a", "session-a", invite, secret, now);
  assert.deepEqual(
    readRecoveryGrant(grant, secret, "user-a", "session-a", now),
    { next: invite },
  );
  assert.equal(
    readRecoveryGrant(grant, secret, "user-b", "session-a", now),
    null,
  );
  assert.equal(
    readRecoveryGrant(grant, secret, "user-a", "session-b", now),
    null,
  );
  assert.equal(
    readRecoveryGrant(
      grant,
      secret,
      "user-a",
      "session-a",
      now + recoveryLifetime * 1000,
    ),
    null,
  );
});
test("recovery grants reject tampering, malformed input and missing signing configuration", () => {
  const grant = createRecoveryGrant(
    "user-a",
    "session-a",
    invite,
    secret,
    1700000000000,
  );
  assert.equal(
    readRecoveryGrant(
      grant.replace(/^./, "x"),
      secret,
      "user-a",
      "session-a",
      1700000000000,
    ),
    null,
  );
  for (const value of [undefined, "", "invalid.signature.extra", "a.b", grant])
    assert.equal(readRecoveryGrant(value, "", "user-a", "session-a"), null);
  assert.throws(() => createRecoveryGrant("u", "s", "/", ""), /not configured/);
});
