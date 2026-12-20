import assert from "node:assert/strict";
import { createPrivateKey, createPublicKey, sign } from "node:crypto";
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { family, publicKey, read, recipes, unwrap } from "./validate.mjs";
import {
  publisherKeyFingerprint,
  displayPublisherKeyFingerprint,
  descriptorSigningBytes,
  parseSignedRecipeDescriptor,
  verifyDescriptorAgainstRecipe,
} from "./sdk.mjs";

const verify = process.argv[2] === "--verify";
assert(process.argv.length === (verify ? 3 : 2), "Usage: node scripts/sign.mjs [--verify]");
const { name, baseUrl, registryId, publisherId, keyId, revision } = family;
const record = { algorithm: "Ed25519", publisherId, keyId, publicKey, status: "active" };
const publisherKeys = [record];
const fingerprint = unwrap(await publisherKeyFingerprint(record));
const displayFingerprint = displayPublisherKeyFingerprint(fingerprint);
const key = await crypto.subtle.importKey(
  "raw",
  Buffer.from(publicKey, "base64url"),
  "Ed25519",
  false,
  ["verify"],
);
let privateKey;
if (!verify) {
  assert(process.env.RECIPES_SIGNING_KEY, "Missing RECIPES_SIGNING_KEY");
  privateKey = createPrivateKey(process.env.RECIPES_SIGNING_KEY);
  assert(
    privateKey.asymmetricKeyType === "ed25519" &&
      createPublicKey(privateKey).export({ format: "jwk" }).x === publicKey,
    "Wrong signing key",
  );
  mkdirSync("signed", { recursive: true });
}
function publish(path, data) {
  const text = JSON.stringify(data, null, 2) + "\n";
  assert(Buffer.byteLength(text) <= 256000, `${path} exceeds fetch limit`);
  if (verify) assert.deepEqual(JSON.parse(read(path)), data, `Mismatch: ${path}`);
  else writeFileSync(path, text);
}
const entries = [];
for (const [providerId, { recipe, path, digest }] of recipes) {
  const bundle = `signed/${providerId}.json`;
  const manifestUrl = baseUrl + path;
  const payload = {
    formatVersion: 2,
    descriptorType: "recipe",
    registryId,
    publisherId,
    providerId,
    version: recipe.version,
    revision,
    keyId,
    digest,
    artifactLocator: manifestUrl,
    declaredDomains: recipe.domains,
    permissions: ["network.http", "storage.local"],
    operations: recipe.capabilities,
    languages: recipe.languages,
    contentFlags: recipe.contentFlags,
  };
  const message = descriptorSigningBytes(payload);
  const signature = verify
    ? JSON.parse(read(bundle)).descriptor.signature
    : sign(null, message, privateKey).toString("base64url");
  const descriptor = unwrap(parseSignedRecipeDescriptor({ ...payload, signature }));
  const bytes = Buffer.from(signature, "base64url");
  assert(
    bytes.toString("base64url") === signature &&
      (await crypto.subtle.verify("Ed25519", key, bytes, message)),
    `Invalid signature: ${providerId}`,
  );
  unwrap(await verifyDescriptorAgainstRecipe(descriptor, recipe));
  publish(bundle, { descriptor, recipe, publisherKeys });
  entries.push({ name: recipe.name, manifestUrl, descriptor, installUrl: baseUrl + bundle });
}
assert.deepEqual(
  readdirSync("signed").sort(),
  [...recipes.keys()].map((id) => `${id}.json`).sort(),
  "Remove obsolete signed files",
);
publish("index.json", {
  name,
  registryUrl: baseUrl + "index.json",
  publisherKeys,
  fingerprint,
  displayFingerprint,
  entries,
});
console.log(`${verify ? "verified" : "signed"} ${entries.length} • ${displayFingerprint}`);
