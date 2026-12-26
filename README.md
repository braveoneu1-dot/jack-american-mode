# Chat with Jack

A simple chat app. Open it and you are already talking with Jack. You can type in English, Japanese, or a mix. Jack answers in casual American English, and you can tap Hear Jack to play his reply in his own voice.

The live app is hosted on ChatGPT Sites. This GitHub repo is a source backup. Changing GitHub does not update the live site by itself.

## What you need on the live site

Keep these in the Site's secret settings. Do not put the real keys in this repo.

- `DEEPSEEK_API_KEY` or `ANTHROPIC_API_KEY` so Jack can reply
- `ELEVENLABS_API_KEY` so Hear Jack can play his cloned voice

Leave `ELEVENLABS_VOICE_ID` blank to use Jack's cloned voice.

## Put a change on the live site

1. Open ChatGPT and go to Sites.
2. Open Jack: American Mode.
3. Ask ChatGPT to apply the change, save a version, and publish it.
4. Open the live site and send Jack a message.

## Check the source

```sh
npm run build
npm run validate
node scripts/smoke.mjs
```
