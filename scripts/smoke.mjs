import assert from "node:assert/strict";
import worker from "../worker/index.js";

const JACK_VOICE_ID = "xgNMrMrzE7FHiO5UzToK";
const page = await worker.fetch(new Request("https://example.test/"), {}, {});
assert.equal(page.status, 200);
const pageText = await page.text();
assert.match(pageText, /Chat with Jack/);
assert.match(pageText, /Hear Jack/);
assert.match(pageText, /og:title/);
assert.match(pageText, /\/og\.jpg/);
assert.match(pageText, /\/api\/chat/);
assert.match(pageText, /\/api\/speech/);
assert.match(pageText, /apple-mobile-web-app-capable/);
assert.match(pageText, /id="mic"/);
assert.doesNotMatch(pageText, /Live Native/);
assert.doesNotMatch(pageText, /Make It/);
assert.doesNotMatch(pageText, /data-mode=/);
const privateName = String.fromCharCode(89, 117, 105, 99, 104, 105);
assert.equal(pageText.toLowerCase().includes(privateName.toLowerCase()), false);
assert.equal(pageText.toLowerCase().includes("braveoneu"), false);
assert.equal(pageText.toLowerCase().includes("github.com"), false);
for (const match of pageText.matchAll(/<script>([\s\S]*?)<\/script>/g)) new Function(match[1]);

const manifestResponse = await worker.fetch(new Request("https://example.test/manifest.webmanifest"), {}, {});
assert.equal(manifestResponse.status, 200);
const manifest = await manifestResponse.json();
assert.equal(manifest.display, "standalone");
assert.equal(manifest.short_name, "Jack");
const iconResponse = await worker.fetch(new Request("https://example.test/app-icon-v4-180.png"), {}, {});
assert.equal(iconResponse.status, 200);
assert.equal(iconResponse.headers.get("content-type"), "image/png");
const ogResponse = await worker.fetch(new Request("https://example.test/og.jpg"), {}, {});
assert.equal(ogResponse.status, 200);
assert.equal(ogResponse.headers.get("content-type"), "image/jpeg");

const health = await worker.fetch(new Request("https://example.test/api/health"), {}, {});
assert.deepEqual(await health.json(), { ready: false, voice: false });

const missing = await worker.fetch(new Request("https://example.test/api/chat", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ messages: [{ role: "user", content: "Hey" }] })
}), {}, {});
assert.equal(missing.status, 503);

let seenMessages = null;
let speechUrl = "";
const originalFetch = globalThis.fetch;
globalThis.fetch = async (url, options = {}) => {
  const href = String(url);
  if (href.includes("api.deepseek.com")) {
    const body = JSON.parse(options.body);
    seenMessages = body.messages;
    assert.equal(body.messages[0].role, "system");
    assert.match(body.messages[0].content, /casual American/);
    assert.equal(body.messages.at(-1).role, "user");
    assert.ok(body.messages.length <= 17);
    return new Response(JSON.stringify({ choices: [{ message: { content: "Yeah, that tracks. What happened next?" } }] }), { status: 200, headers: { "content-type": "application/json" } });
  }
  if (href.includes("/text-to-speech/")) {
    speechUrl = href;
    return new Response(new Uint8Array([73, 68, 51]), { status: 200, headers: { "content-type": "audio/mpeg" } });
  }
  throw new Error("Unexpected network call " + href);
};

const longHistory = [];
for (let i = 0; i < 20; i++) {
  longHistory.push({ role: "user", content: "Message " + i + " from the chat." });
  longHistory.push({ role: "assistant", content: "Reply " + i });
}
longHistory.push({ role: "user", content: "今日ちょっと疲れた。英語だとどう言う？" });
const replied = await worker.fetch(new Request("https://example.test/api/chat", {
  method: "POST",
  headers: { "content-type": "application/json", "x-jack-chat-id": "chat_smokehistory0001", "cf-connecting-ip": "203.0.113.10" },
  body: JSON.stringify({ messages: longHistory })
}), { DEEPSEEK_API_KEY: "deepseek-secret-test-key" }, {});
assert.equal(replied.status, 200);
assert.equal((await replied.json()).reply, "Yeah, that tracks. What happened next?");
assert.equal(seenMessages.length, 16);
assert.equal(seenMessages[1].content, "Message 13 from the chat.");
assert.equal(seenMessages.at(-1).content, "今日ちょっと疲れた。英語だとどう言う？");

const spoken = await worker.fetch(new Request("https://example.test/api/speech", {
  method: "POST",
  headers: { "content-type": "application/json", "x-jack-chat-id": "chat_smokehistory0001" },
  body: JSON.stringify({ text: "Yeah, that tracks." })
}), { ELEVENLABS_API_KEY: "eleven-secret-test-key" }, {});
assert.equal(spoken.status, 200);
assert.match(speechUrl, new RegExp("/text-to-speech/" + JACK_VOICE_ID + "/stream"));

const overridden = await worker.fetch(new Request("https://example.test/api/speech", {
  method: "POST",
  headers: { "content-type": "application/json", "x-jack-chat-id": "chat_smokeoverride001" },
  body: JSON.stringify({ text: "Override check." })
}), { ELEVENLABS_API_KEY: "eleven-secret-test-key", ELEVENLABS_VOICE_ID: "voice-override-id" }, {});
assert.equal(overridden.status, 200);
assert.match(speechUrl, /\/text-to-speech\/voice-override-id\/stream/);

let limited = null;
for (let i = 0; i < 61; i++) {
  limited = await worker.fetch(new Request("https://example.test/api/chat", {
    method: "POST",
    headers: { "content-type": "application/json", "x-jack-chat-id": "chat_smokelimit000001", "cf-connecting-ip": "203.0.113.20" },
    body: JSON.stringify({ messages: [{ role: "user", content: "Still here." }] })
  }), { DEEPSEEK_API_KEY: "deepseek-secret-test-key" }, {});
}
assert.equal(limited.status, 429);
assert.match((await limited.json()).error, /tomorrow/i);

globalThis.fetch = originalFetch;
console.log("Worker smoke test passed");
