import { test } from "node:test";
import assert from "node:assert/strict";
import {
  localDay,
  missedDay,
  participantState,
  safeNext,
  validateLogs,
} from "../lib/domain";
import { demoData } from "../lib/demo";

test("the challenge timezone, including DST changes, determines the day", () => {
  assert.equal(
    localDay("America/Chicago", new Date("2027-01-05T05:59:59Z")),
    "2027-01-04",
  );
  assert.equal(
    localDay("America/Chicago", new Date("2027-01-05T06:00:00Z")),
    "2027-01-05",
  );
  assert.equal(
    localDay("America/Chicago", new Date("2027-03-15T04:59:59Z")),
    "2027-03-14",
  );
  assert.equal(
    localDay("America/Chicago", new Date("2027-03-15T05:00:00Z")),
    "2027-03-15",
  );
});
test("a missing current-day submission is due, not eliminated; a closed missed day is eliminated", () => {
  const data = demoData();
  assert.equal(participantState(data, data.members[0]), "Due today");
  assert.equal(
    missedDay(data.challenge, "demo-you", data.checkIns, "2027-01-04"),
    null,
  );
  assert.equal(
    missedDay(data.challenge, "demo-you", data.checkIns, "2027-01-05"),
    "2027-01-04",
  );
  assert.equal(participantState(data, data.members[4]), "Eliminated");
});
test("an eliminated member stays eliminated even if their data was subsequently changed", () => {
  const data = demoData();
  data.members[0].eliminated_on = "2027-01-01";
  assert.equal(participantState(data, data.members[0]), "Eliminated");
});
test("unfinished proof and required reflection cannot be submitted", () => {
  assert.ok(validateLogs(" ", "Walked for 20 minutes", "", false));
  assert.ok(validateLogs("Logged meals", "Walked for 20 minutes", "", true));
  assert.equal(
    validateLogs("Logged meals", "Walked for 20 minutes", "", false),
    null,
  );
});
test("email and login redirects cannot leave the known application paths", () => {
  for (const path of [
    "//evil.example",
    "https://evil.example",
    "/%2f%2fevil.example",
    "/dashboard?next=https://evil.example",
    "/join/../../evil.example",
  ])
    assert.equal(safeNext(path), "/dashboard");
  const path = "/join/1234567890abcdef1234567890abcdef";
  assert.equal(safeNext(path), path);
});
