import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { parseRecipeDocument, recipeDocumentDigest } from "./sdk.mjs";

export const read = (path) => readFileSync(path, "utf8");
export function unwrap(result) {
  if (!result.ok) throw new Error(result.error.message);
  return result.value;
}
export const family = JSON.parse(read("family.json"));
for (const id of [family.registryId, family.publisherId, family.keyId]) {
  assert(typeof id === "string" && /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(id));
}
assert(family.name.trim() && Number.isSafeInteger(family.revision) && family.revision > 0);
const base = new URL(family.baseUrl);
assert(
  base.protocol === "https:" &&
    !base.username &&
    !base.password &&
    !base.search &&
    !base.hash &&
    base.href.endsWith("/") &&
    base.href === family.baseUrl,
  "Use a canonical HTTPS Pages base URL ending in /",
);
export const publicKey = read("keys/publisher.ed25519.pub").trim();
const bytes = Buffer.from(publicKey, "base64url");
assert(bytes.length === 32 && bytes.toString("base64url") === publicKey, "Invalid public key");

export const recipes = new Map();
for (const file of readdirSync("recipes").sort()) {
  if (!file.endsWith(".json")) continue;
  assert(/^[a-zA-Z0-9_.-]+\.json$/.test(file), file);
  const path = `recipes/${file}`;
  const recipe = unwrap(parseRecipeDocument(read(path)));
  assert(!recipes.has(recipe.id), `Duplicate provider ${recipe.id}`);
  const digest = await recipeDocumentDigest(recipe);
  recipes.set(recipe.id, { recipe, path, digest });
  console.log(`valid ${recipe.id}@${recipe.version} sha256=${digest}`);
}
assert(recipes.size, "No recipes");
