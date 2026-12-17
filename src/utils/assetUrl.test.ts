import test from "node:test";
import assert from "node:assert/strict";
import { resolvePublicAssetUrl } from "./assetUrl";

test("resolvePublicAssetUrl resolves root, relative, and GitHub Pages subpath bases cleanly", () => {
  assert.equal(
    resolvePublicAssetUrl("/assets/audio/turma-6F-pt.mp3", "/"),
    "/assets/audio/turma-6F-pt.mp3"
  );
  assert.equal(
    resolvePublicAssetUrl("/assets/audio/turma-6F-pt.mp3", "./"),
    "./assets/audio/turma-6F-pt.mp3"
  );
  assert.equal(
    resolvePublicAssetUrl("/assets/aistudio/poster.png", "/trabalhos-reciclagem/"),
    "/trabalhos-reciclagem/assets/aistudio/poster.png"
  );
  assert.equal(
    resolvePublicAssetUrl("assets/aistudio/poster.png", "/trabalhos-reciclagem"),
    "/trabalhos-reciclagem/assets/aistudio/poster.png"
  );
});

test("resolvePublicAssetUrl leaves absolute, data, and blob URLs untouched", () => {
  assert.equal(
    resolvePublicAssetUrl("https://example.com/img.png", "./"),
    "https://example.com/img.png"
  );
  assert.equal(
    resolvePublicAssetUrl("data:image/png;base64,abc", "/repo/"),
    "data:image/png;base64,abc"
  );
  assert.equal(
    resolvePublicAssetUrl("blob:https://example.com/123", "/repo/"),
    "blob:https://example.com/123"
  );
});
