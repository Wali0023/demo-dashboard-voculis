import assert from "node:assert/strict";
import test from "node:test";

import { createFixturePartnerApiClient } from "../src/api/fixturePartnerApiClient.ts";

test("fixture client exposes selectable voices", async () => {
  const client = createFixturePartnerApiClient();
  const result = await client.getVoices();

  assert.equal(result.error, null);
  assert.ok(result.data.length >= 3);
  assert.deepEqual(result.data[0], {
    id: "voice-alva",
    name: "Alva",
    displayName: "Alva - Swedish Receptionist",
    provider: "ElevenLabs",
    locale: "sv-SE",
  });
});

test("fixture client exposes selectable languages with display names", async () => {
  const client = createFixturePartnerApiClient();
  const result = await client.getLanguages();

  assert.equal(result.error, null);
  assert.ok(result.data.length >= 3);
  assert.deepEqual(result.data[0], {
    id: "sv",
    name: "Swedish",
    nativeName: "Svenska",
  });
});
