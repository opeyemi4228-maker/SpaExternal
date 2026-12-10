import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizePhone } from "../lib/phone.js";

test("normalises Nigerian numbers to E.164", () => {
  for (const v of ["08031234567", "8031234567", "2348031234567", "+234 803 123 4567", "0803-123-4567"]) {
    assert.equal(normalizePhone(v), "+2348031234567", v);
  }
  assert.equal(normalizePhone("12345"), null);
  assert.equal(normalizePhone("+447700900123"), "+447700900123");
});
