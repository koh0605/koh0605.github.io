import assert from "node:assert/strict";
import test from "node:test";
import worker from "../src/worker.js";

function mockEnv() {
  const store = new Map();
  return {
    store,
    READ_COUNTS: {
      async get(key) { return store.get(key) ?? null; },
      async put(key, value) { store.set(key, value); },
      async delete(key) { store.delete(key); },
    },
    ASSETS: {
      async fetch() { return new Response("asset", { status: 200 }); },
    },
  };
}

const request = (method, body) => new Request("https://kohshoko.com/api/read/superman", {
  method,
  headers: { "content-type": "application/json" },
  body: body ? JSON.stringify(body) : undefined,
});

test("read counter is idempotent for the same browser token", async () => {
  const env = mockEnv();
  const body = { voterToken: "test-token-1234567890" };

  let response = await worker.fetch(request("POST", body), env);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { articleId: "superman", count: 1, counted: true });

  response = await worker.fetch(request("POST", body), env);
  assert.deepEqual(await response.json(), { articleId: "superman", count: 1, counted: true });

  response = await worker.fetch(request("GET"), env);
  assert.deepEqual(await response.json(), { articleId: "superman", count: 1 });

  response = await worker.fetch(request("DELETE", body), env);
  assert.deepEqual(await response.json(), { articleId: "superman", count: 0, counted: false });
});

test("unknown article and missing token are rejected", async () => {
  const env = mockEnv();
  let response = await worker.fetch(new Request("https://kohshoko.com/api/read/unknown"), env);
  assert.equal(response.status, 404);
  response = await worker.fetch(request("POST", {}), env);
  assert.equal(response.status, 400);
});
