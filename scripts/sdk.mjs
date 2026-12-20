// ../mangaverse/packages/shared/src/result.ts
function ok(value) {
  return { ok: true, value };
}
function err(error) {
  return { ok: false, error };
}
function createAppError(input) {
  return {
    code: input.code,
    message: input.message,
    ...input.cause !== void 0 ? { cause: input.cause } : {},
    ...input.providerId !== void 0 ? { providerId: input.providerId } : {},
    ...input.retryable !== void 0 ? { retryable: input.retryable } : {},
    ...input.details !== void 0 ? { details: input.details } : {}
  };
}

// ../mangaverse/packages/shared/src/object.ts
function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// ../mangaverse/packages/shared/src/manga.ts
function toProviderId(id) {
  return id;
}

// ../mangaverse/packages/shared/src/provider.ts
import { z as z2 } from "zod";

// ../mangaverse/packages/shared/src/content-selection.ts
import { z } from "zod";

// ../mangaverse/packages/shared/src/language-tags.ts
var UNKNOWN_LANGUAGE_TAG = "und";
var MAX_LANGUAGE_TAG_LENGTH = 35;
var MAX_CONTENT_LANGUAGES = 32;
var UNKNOWN_SPELLINGS = /* @__PURE__ */ new Set(["und", "unknown"]);
var LANGUAGE_SUBTAG = /^[A-Za-z]{2,3}$/;
var SCRIPT_SUBTAG = /^[A-Za-z]{4}$/;
var REGION_SUBTAG = /^(?:[A-Za-z]{2}|[0-9]{3})$/;
var VARIANT_SUBTAG = /^(?:[A-Za-z0-9]{5,8}|[0-9][A-Za-z0-9]{3})$/;
function isVariantOrLater(parts, index) {
  return parts.slice(index).every((part) => VARIANT_SUBTAG.test(part));
}
function parseTag(value) {
  if (value.length === 0 || value.length > MAX_LANGUAGE_TAG_LENGTH) return void 0;
  const parts = value.split("-");
  if (parts.some((part) => part.length === 0)) return void 0;
  const language = parts[0];
  if (language === void 0 || !LANGUAGE_SUBTAG.test(language)) return void 0;
  let index = 1;
  let script;
  let region;
  const next = parts[index];
  if (next !== void 0 && SCRIPT_SUBTAG.test(next)) {
    script = next;
    index += 1;
  }
  const maybeRegion = parts[index];
  if (maybeRegion !== void 0 && REGION_SUBTAG.test(maybeRegion)) {
    region = maybeRegion;
    index += 1;
  }
  const variants = parts.slice(index);
  if (variants.length > 2) return void 0;
  if (!isVariantOrLater(parts, index)) return void 0;
  return {
    language: language.toLowerCase(),
    ...script !== void 0 ? { script: capitalize(script) } : {},
    ...region !== void 0 ? { region: region.toUpperCase() } : {},
    variants: variants.map((variant) => variant.toLowerCase())
  };
}
function capitalize(value) {
  return `${value.slice(0, 1).toUpperCase()}${value.slice(1).toLowerCase()}`;
}
function formatTag(tag) {
  return [
    tag.language,
    ...tag.script !== void 0 ? [tag.script] : [],
    ...tag.region !== void 0 ? [tag.region] : [],
    ...tag.variants
  ].join("-");
}
function aliasFor(raw, aliases) {
  if (aliases === void 0) return void 0;
  const direct = aliases[raw];
  if (typeof direct === "string") return direct;
  const lowered = raw.toLowerCase();
  for (const [key, value] of Object.entries(aliases)) {
    if (key.toLowerCase() === lowered && typeof value === "string") return value;
  }
  return void 0;
}
function normalizeLanguageTag(raw, aliases) {
  if (typeof raw !== "string") return void 0;
  const trimmed = raw.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_LANGUAGE_TAG_LENGTH) return void 0;
  if (UNKNOWN_SPELLINGS.has(trimmed.toLowerCase())) return UNKNOWN_LANGUAGE_TAG;
  const aliased = aliasFor(trimmed, aliases) ?? trimmed;
  const parsed = parseTag(aliased);
  return parsed === void 0 ? void 0 : formatTag(parsed);
}
function normalizeContentLanguages(raw, options = {}) {
  const max = options.max ?? MAX_CONTENT_LANGUAGES;
  const out = [];
  for (const entry of raw) {
    if (out.length >= max) break;
    const tag = normalizeLanguageTag(entry, options.aliases);
    if (tag === void 0 || out.includes(tag)) continue;
    out.push(tag);
  }
  return out;
}

// ../mangaverse/packages/shared/src/content-selection.ts
var ALL_CONTENT_LANGUAGES = { kind: "all" };
var INHERIT_CONTENT_SELECTION = { kind: "inherit" };
var CONTENT_SELECTION_MESSAGE = "Content selection must be all languages or a non-empty list of language codes.";
var PROVIDER_CONTENT_SELECTION_MESSAGE = "Provider content selection must inherit, be all languages, or be a non-empty list of language codes.";
function onlyContentLanguages(raw) {
  const tags = normalizeContentLanguages(raw);
  return tags.length === 0 ? void 0 : { kind: "only", tags };
}
function parseContentSelection(raw) {
  if (typeof raw !== "object" || raw === null) return void 0;
  const record3 = raw;
  if (record3.kind === "all") return ALL_CONTENT_LANGUAGES;
  if (record3.kind !== "only" || !Array.isArray(record3.tags)) return void 0;
  return onlyContentLanguages(record3.tags);
}
function parseProviderContentSelection(raw) {
  if (typeof raw === "object" && raw !== null && raw.kind === "inherit") {
    return INHERIT_CONTENT_SELECTION;
  }
  return parseContentSelection(raw);
}
function strictSelectionTags(raw) {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > MAX_CONTENT_LANGUAGES) return false;
  for (const entry of raw) {
    if (typeof entry !== "string" || entry.length > MAX_LANGUAGE_TAG_LENGTH) return false;
    if (normalizeLanguageTag(entry) === void 0) return false;
  }
  return true;
}
function parseStrictContentSelection(raw) {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return void 0;
  const record3 = raw;
  if (record3.kind === "all") return ALL_CONTENT_LANGUAGES;
  if (record3.kind !== "only" || !strictSelectionTags(record3.tags)) return void 0;
  return parseContentSelection(raw);
}
function parseStrictProviderContentSelection(raw) {
  if (typeof raw === "object" && raw !== null && !Array.isArray(raw)) {
    if (raw.kind === "inherit") {
      return INHERIT_CONTENT_SELECTION;
    }
  }
  return parseStrictContentSelection(raw);
}
function legacyContentSelection(raw) {
  if (!Array.isArray(raw)) return void 0;
  return onlyContentLanguages(raw);
}
var contentSelectionSchema = z.unknown().transform((value, context) => {
  const parsed = parseContentSelection(value);
  if (parsed === void 0) {
    context.addIssue({ code: "custom", message: CONTENT_SELECTION_MESSAGE });
    return z.NEVER;
  }
  return parsed;
});
var providerContentSelectionSchema = z.unknown().transform((value, context) => {
  const parsed = parseProviderContentSelection(value);
  if (parsed === void 0) {
    context.addIssue({ code: "custom", message: PROVIDER_CONTENT_SELECTION_MESSAGE });
    return z.NEVER;
  }
  return parsed;
});

// ../mangaverse/packages/shared/src/provider.ts
var CAPABILITY_KEYS = [
  "discovery.search",
  "discovery.advancedSearch",
  "discovery.latest",
  "discovery.popular",
  "discovery.browse",
  "metadata.details",
  "metadata.chapters",
  "metadata.pages",
  "metadata.recommendations",
  "metadata.relatedTitles",
  "metadata.tags",
  "metadata.languages",
  "auth.login",
  "auth.logout",
  "auth.library",
  "content.nsfw",
  "content.ratingFilter",
  "content.tagFilter",
  "download.chapters",
  "download.pages",
  "tracking.sync",
  "tracking.link",
  "ops.officialApi",
  "ops.scraping",
  "ops.antiBot"
];
var PERMISSION_KEYS = [
  "network.http",
  "network.websocket",
  "storage.local",
  "storage.read",
  "storage.write"
];
var CAPABILITIES_MESSAGE = "Manifest capabilities must be a non-empty object of known boolean flags.";
var LANGUAGES_MESSAGE = "Manifest languages must be a non-empty array of non-empty strings.";
var nonEmptyString = (message) => z2.string({ error: message }).refine((value) => value.trim().length > 0, { error: message });
var httpUrl = (message) => z2.url({ protocol: /^https?$/, error: message });
var optionalText = z2.unknown().transform((value) => typeof value === "string" ? value : void 0).exactOptional();
var optionalNonEmptyText = z2.unknown().transform((value) => typeof value === "string" && value.trim().length > 0 ? value : void 0).exactOptional();
var capabilityDetailSchema = z2.object(
  {
    key: z2.enum(CAPABILITY_KEYS, { error: "Capability detail key is invalid." }),
    supported: z2.boolean({ error: "Capability detail supported must be boolean." }),
    rateLimitRpm: z2.number({ error: "Capability detail rateLimitRpm must be non-negative." }).min(0, { error: "Capability detail rateLimitRpm must be non-negative." }).exactOptional(),
    requiresAuth: z2.boolean({ error: "Capability detail requiresAuth must be boolean." }).exactOptional(),
    knownRestrictions: z2.array(nonEmptyString("Capability detail knownRestrictions must be non-empty strings."), {
      error: "Capability detail knownRestrictions must be non-empty strings."
    }).exactOptional()
  },
  { error: "Each capability detail must be an object." }
);
var providerSettingsSupportSchema = z2.object(
  {
    regionLocales: z2.array(nonEmptyString("settingsSupport.regionLocales must be non-empty strings.")).min(1, { error: "settingsSupport.regionLocales must be a non-empty array." }).exactOptional(),
    defaultSorts: z2.array(nonEmptyString("settingsSupport.defaultSorts must be non-empty strings.")).min(1, { error: "settingsSupport.defaultSorts must be a non-empty array." }).exactOptional(),
    providerOptionKeys: z2.array(nonEmptyString("settingsSupport.providerOptionKeys must be non-empty strings.")).min(1, { error: "settingsSupport.providerOptionKeys must be a non-empty array." }).exactOptional()
  },
  { error: "Manifest settingsSupport must be an object." }
).exactOptional();
var DOMAIN_PATTERN = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/;
function isProviderDomainPattern(value) {
  const host = value.startsWith("*.") ? value.slice(2) : value;
  return DOMAIN_PATTERN.test(host);
}
var providerDomainPatternSchema = z2.string({ error: "Manifest network.domains entries must be strings." }).trim().toLowerCase().refine(isProviderDomainPattern, {
  error: "Manifest network.domains entries must be bare hostnames or a leading wildcard such as *.example.org."
});
var providerManifestSchema = z2.object(
  {
    id: nonEmptyString("Manifest id is required."),
    name: nonEmptyString("Manifest name is required."),
    version: nonEmptyString("Manifest version is required."),
    source: z2.object(
      {
        url: httpUrl("Manifest source.url must be a valid http/https URL."),
        homepageUrl: httpUrl(
          "Manifest source.homepageUrl must be a valid http/https URL."
        ).exactOptional(),
        manifestUrl: httpUrl(
          "Manifest source.manifestUrl must be a valid http/https URL."
        ).exactOptional(),
        publisher: optionalNonEmptyText
      },
      { error: "Manifest source.url must be a valid http/https URL." }
    ),
    compatibility: z2.object(
      {
        minAppVersion: optionalNonEmptyText,
        maxAppVersion: optionalNonEmptyText,
        platforms: z2.array(
          z2.enum(["web", "desktop", "mobile"], {
            error: "Manifest compatibility.platforms has invalid entry."
          }),
          { error: "Manifest compatibility.platforms must be a non-empty array." }
        ).min(1, { error: "Manifest compatibility.platforms must be a non-empty array." })
      },
      { error: "Manifest compatibility is required." }
    ),
    network: z2.object(
      {
        domains: z2.array(providerDomainPatternSchema, {
          error: "Manifest network.domains must be an array."
        }).min(1, { error: "Manifest network.domains must be a non-empty array." }).max(32, { error: "Manifest network.domains has too many entries." })
      },
      { error: "Manifest network must be an object." }
    ).exactOptional(),
    capabilities: z2.partialRecord(
      z2.enum(CAPABILITY_KEYS, { error: CAPABILITIES_MESSAGE }),
      z2.boolean({ error: CAPABILITIES_MESSAGE }),
      { error: CAPABILITIES_MESSAGE }
    ).refine((value) => Object.keys(value).length > 0, { error: CAPABILITIES_MESSAGE }),
    capabilityDetails: z2.array(capabilityDetailSchema, { error: "Manifest capabilityDetails must be an array." }).exactOptional(),
    settingsSupport: providerSettingsSupportSchema,
    permissions: z2.array(
      z2.enum(PERMISSION_KEYS, { error: "Manifest permissions contains unknown permission." }),
      {
        error: "Manifest permissions must be a non-empty array."
      }
    ).min(1, { error: "Manifest permissions must be a non-empty array." }),
    languages: z2.array(nonEmptyString(LANGUAGES_MESSAGE), { error: LANGUAGES_MESSAGE }).min(1, { error: LANGUAGES_MESSAGE }),
    contentFlags: z2.object(
      {
        nsfw: z2.boolean({ error: "Manifest contentFlags.nsfw must be boolean." }),
        suggestive: z2.boolean({ error: "Manifest contentFlags.suggestive must be boolean." }),
        violence: z2.boolean({ error: "Manifest contentFlags.violence must be boolean." })
      },
      { error: "Manifest contentFlags is required." }
    ),
    description: optionalText,
    checksum: optionalNonEmptyText,
    signature: optionalNonEmptyText,
    recipe: z2.record(z2.string(), z2.unknown()).exactOptional(),
    approvedForWeb: z2.boolean().exactOptional()
  },
  { error: "Manifest must be an object." }
);
var providerSettingsSchema = z2.object({
  enabled: z2.boolean().exactOptional(),
  contentSelection: providerContentSelectionSchema.exactOptional(),
  /**
   * Legacy input only. `validateProviderSettings` reads it as an `only`
   * override and never writes it back; the stored key is `contentSelection`.
   */
  preferredLanguages: z2.array(z2.string()).exactOptional(),
  nsfwAllowed: z2.boolean().exactOptional(),
  includedTags: z2.array(z2.string()).exactOptional(),
  excludedTags: z2.array(z2.string()).exactOptional(),
  contentRatingFilters: z2.array(
    z2.enum(["unknown", "safe", "suggestive", "mature", "explicit"])
  ).exactOptional(),
  regionLocale: z2.string().exactOptional(),
  authStatePlaceholder: z2.enum(["anonymous", "session", "unknown"]).exactOptional(),
  providerOptions: z2.record(z2.string(), z2.unknown()).exactOptional(),
  rateLimitOverrideRpm: z2.number().exactOptional(),
  defaultSort: z2.string().exactOptional()
});
function validateProviderManifest(input) {
  const parsed = providerManifestSchema.safeParse(input);
  if (!parsed.success) {
    return err(
      createAppError({
        code: "provider.manifest.invalid",
        message: parsed.error.issues[0]?.message ?? "Manifest is invalid."
      })
    );
  }
  const data = parsed.data;
  return ok({
    id: toProviderId(data.id),
    name: data.name,
    version: data.version,
    ...data.description !== void 0 ? { description: data.description } : {},
    source: {
      url: data.source.url,
      ...data.source.homepageUrl !== void 0 ? { homepageUrl: data.source.homepageUrl } : {},
      ...data.source.manifestUrl !== void 0 ? { manifestUrl: data.source.manifestUrl } : {},
      ...data.source.publisher !== void 0 ? { publisher: data.source.publisher } : {}
    },
    compatibility: {
      ...data.compatibility.minAppVersion !== void 0 ? { minAppVersion: data.compatibility.minAppVersion } : {},
      ...data.compatibility.maxAppVersion !== void 0 ? { maxAppVersion: data.compatibility.maxAppVersion } : {},
      platforms: data.compatibility.platforms
    },
    ...data.network !== void 0 ? { network: { domains: data.network.domains } } : {},
    capabilities: data.capabilities,
    ...data.capabilityDetails !== void 0 ? { capabilityDetails: data.capabilityDetails } : {},
    ...data.settingsSupport !== void 0 ? { settingsSupport: data.settingsSupport } : {},
    permissions: data.permissions,
    languages: data.languages,
    contentFlags: data.contentFlags,
    ...data.checksum !== void 0 ? { checksum: data.checksum } : {},
    ...data.signature !== void 0 ? { signature: data.signature } : {},
    ...data.recipe !== void 0 ? { recipe: data.recipe } : {},
    ...data.approvedForWeb !== void 0 ? { approvedForWeb: data.approvedForWeb } : {}
  });
}
function providerDomainsAllowHost(domains, host) {
  const normalized = host.trim().toLowerCase().replace(/\.$/, "");
  if (normalized.length === 0 || normalized.includes("/") || normalized.includes(":") || normalized.includes("@") || /\s/.test(normalized)) {
    return false;
  }
  return domains.some((pattern) => {
    if (!pattern.startsWith("*.")) return normalized === pattern;
    const suffix = pattern.slice(1);
    return normalized.endsWith(suffix) && normalized !== suffix.slice(1);
  });
}

// ../mangaverse/packages/shared/src/locator-expiry.ts
var LOCATOR_EXPIRY_MAX_TTL_MS = 15 * 6e4;

// ../mangaverse/packages/shared/src/reader-settings.ts
import { z as z3 } from "zod";

// ../mangaverse/packages/shared/src/keyboard-shortcuts.ts
var KEYBOARD_SHORTCUT_MODIFIERS = ["Control", "Alt", "Shift", "Meta"];
var RESERVED_KEYS = ["Escape", "Tab"];
function normalizeShortcutKey(key) {
  if (key === " ") return "Space";
  return key.length === 1 ? key.toLowerCase() : key;
}
function normalizeModifiers(modifiers) {
  if (modifiers === void 0) return [];
  const known = modifiers.filter(
    (modifier) => KEYBOARD_SHORTCUT_MODIFIERS.includes(modifier)
  );
  return [...new Set(known)].sort(
    (left, right) => KEYBOARD_SHORTCUT_MODIFIERS.indexOf(left) - KEYBOARD_SHORTCUT_MODIFIERS.indexOf(right)
  );
}
function normalizeKeyboardShortcut(shortcut) {
  const modifiers = normalizeModifiers(shortcut.modifiers);
  return {
    action: shortcut.action,
    key: normalizeShortcutKey(shortcut.key),
    ...modifiers.length > 0 ? { modifiers: [...modifiers] } : {}
  };
}
function keyboardShortcutId(shortcut) {
  const normalized = normalizeKeyboardShortcut(shortcut);
  return `${(normalized.modifiers ?? []).join("+")}\0${normalized.key}`;
}
function isReservedShortcutKey(key) {
  const normalized = normalizeShortcutKey(key);
  return RESERVED_KEYS.some((reserved) => reserved.toLowerCase() === normalized.toLowerCase());
}

// ../mangaverse/packages/shared/src/reader-settings.ts
var PREFETCH_BUDGET_DEFAULT_BYTES = 250 * 1024 * 1024;
var PREFETCH_BUDGET_MAX_BYTES = 2 * 1024 * 1024 * 1024;
var READER_PRELOAD_MAX = 10;
var READER_STRIP_GAP_MAX = 64;
var READER_NEXT_CHAPTER_THRESHOLD_DEFAULT_PERCENT = 25;
var READER_STRIP_WIDTH_MIN_PERCENT = 40;
var READER_STRIP_WIDTH_AUTO_PERCENT = 100;
var readingModeSchema = z3.enum(["auto", "rtl", "ltr", "vertical"], {
  error: "Invalid readingMode."
});
var pageLayoutSchema = z3.enum(["auto", "single", "double", "smartSpread"], {
  error: "Invalid pageLayout."
});
var fitModeSchema = z3.enum(["auto", "width", "height", "contain", "cover", "original"], {
  error: "Invalid fitMode."
});
var tapZoneLayoutSchema = z3.enum(["leftRight", "lShaped", "grid"], {
  error: "Invalid tapZoneLayout."
});
var pageTransitionSchema = z3.enum(["none", "fade", "slide"], {
  error: "Invalid pageTransition."
});
var navigationDirectionSchema = z3.enum(["default", "inverted"], {
  error: "Invalid navigationDirection."
});
var wheelBehaviorSchema = z3.enum(["none", "scroll", "zoom"], {
  error: "Invalid wheelBehavior."
});
var chromeVisibilitySchema = z3.enum(["auto", "always", "hidden"], {
  error: "Invalid chromeVisibility."
});
var keyboardShortcutActionSchema = z3.enum(
  [
    "nextPage",
    "prevPage",
    "firstPage",
    "lastPage",
    "nextChapter",
    "prevChapter",
    "toggleChrome",
    "toggleFullscreen"
  ],
  { error: "Unknown shortcut action." }
);
var keyboardShortcutSchema = z3.object(
  {
    action: keyboardShortcutActionSchema,
    key: z3.string({ error: "Shortcut key must be a string." }).min(1, { error: "Shortcut key must not be empty." }).refine((key) => !isReservedShortcutKey(key), {
      error: "Escape and Tab are reserved by the reader."
    }),
    modifiers: z3.array(z3.enum(["Control", "Alt", "Shift", "Meta"], { error: "Unknown shortcut modifier." }), {
      error: "Shortcut modifiers must be an array."
    }).exactOptional()
  },
  { error: "Each keyboard shortcut must be an object." }
);
var keyboardShortcutListSchema = z3.preprocess(
  (value) => value ?? [],
  z3.array(keyboardShortcutSchema, { error: "keyboardShortcuts must be an array." }).superRefine((shortcuts, ctx) => {
    const actions = /* @__PURE__ */ new Set();
    const bindings = /* @__PURE__ */ new Set();
    shortcuts.forEach((shortcut, index) => {
      if (actions.has(shortcut.action)) {
        ctx.addIssue({
          code: "custom",
          message: "Each shortcut action can be bound only once.",
          path: [index, "action"]
        });
      }
      actions.add(shortcut.action);
      const id = keyboardShortcutId(shortcut);
      if (bindings.has(id)) {
        ctx.addIssue({
          code: "custom",
          message: "Each shortcut key can be bound only once.",
          path: [index, "key"]
        });
      }
      bindings.add(id);
    });
    if (shortcuts.length > 0 && actions.size !== keyboardShortcutActionSchema.options.length) {
      ctx.addIssue({
        code: "custom",
        message: "Every shortcut action must be bound.",
        path: []
      });
    }
  })
);
var prefetchBudgetBytesMessage = `prefetchBudgetBytes must be 0 (unlimited) or between 1 and ${PREFETCH_BUDGET_MAX_BYTES}.`;
var prefetchBudgetBytesSchema = z3.number({ error: prefetchBudgetBytesMessage }).int({ error: prefetchBudgetBytesMessage }).min(0, { error: prefetchBudgetBytesMessage }).max(PREFETCH_BUDGET_MAX_BYTES, { error: prefetchBudgetBytesMessage });
var preloadMessage = (field) => `${field} must be between 0 and ${READER_PRELOAD_MAX}.`;
function preloadCountSchema(field) {
  return z3.number({ error: preloadMessage(field) }).min(0, { error: preloadMessage(field) }).max(READER_PRELOAD_MAX, { error: preloadMessage(field) });
}
var verticalGapMessage = `verticalGapPx must be between 0 and ${READER_STRIP_GAP_MAX}.`;
var stripWidthMessage = `maxStripWidthPercent must be a whole number between ${READER_STRIP_WIDTH_MIN_PERCENT} and ${READER_STRIP_WIDTH_AUTO_PERCENT}.`;
var nextChapterThresholdMessage = "nextChapterThresholdPercent must be a whole number between 0 and 100.";
var spreadOffsetSchema = z3.union([z3.literal(0), z3.literal(1)], {
  error: "spreadOffset must be 0 or 1."
});
var widePageModeSchema = z3.enum(["isolate", "split"], {
  error: "Invalid widePageMode."
});
var tilingThresholdSchema = z3.union(
  [z3.literal("auto"), z3.literal(4096), z3.literal(8192), z3.literal(16384)],
  { error: "tilingThreshold must be auto, 4096, 8192 or 16384." }
);
var displayDownscaleSchema = z3.enum(["auto", "off"], {
  error: "Invalid displayDownscale."
});
var readerSettingsFields = {
  readingMode: readingModeSchema,
  pageLayout: pageLayoutSchema,
  fitMode: fitModeSchema,
  tapZoneLayout: tapZoneLayoutSchema,
  tapZoneDebugOverlay: z3.boolean({ error: "tapZoneDebugOverlay must be boolean." }),
  navigationDirection: navigationDirectionSchema,
  pageTransition: pageTransitionSchema,
  chromeVisibility: chromeVisibilitySchema,
  /** Number of upcoming pages to speculatively preload. */
  preloadAhead: preloadCountSchema("preloadAhead"),
  /** Pages kept warm behind the active one; rows saved before it existed read the default. */
  preloadBehind: preloadCountSchema("preloadBehind").default(1),
  /**
   * Maximum bytes of newly downloaded pages to prefetch per chapter.
   * 0 means unlimited; otherwise the allowed range is 1 byte–2 GiB.
   */
  prefetchBudgetBytes: z3.preprocess(
    (value) => value ?? PREFETCH_BUDGET_DEFAULT_BYTES,
    prefetchBudgetBytesSchema
  ),
  /** Vertical gap between strips in vertical mode (px). */
  verticalGapPx: z3.number({ error: verticalGapMessage }).min(0, { error: verticalGapMessage }).max(READER_STRIP_GAP_MAX, { error: verticalGapMessage }),
  minZoom: z3.number({ error: "minZoom is invalid." }).min(0.25, { error: "minZoom is invalid." }),
  maxZoom: z3.number({ error: "maxZoom is invalid." }).max(10, { error: "maxZoom is invalid." }),
  /** Default zoom level after a double-tap (e.g. 1.5 = 150%). */
  doubleTapZoom: z3.number({ error: "doubleTapZoom must be between 1 and 5." }).min(1, { error: "doubleTapZoom must be between 1 and 5." }).max(5, { error: "doubleTapZoom must be between 1 and 5." }),
  /** Pinch zoom sensitivity multiplier. */
  pinchSensitivity: z3.number({ error: "pinchSensitivity must be between 0 and 5 (exclusive 0)." }).positive({ error: "pinchSensitivity must be between 0 and 5 (exclusive 0)." }).max(5, { error: "pinchSensitivity must be between 0 and 5 (exclusive 0)." }),
  /** General gesture sensitivity multiplier for tap, pan, and navigation thresholds. */
  gestureSensitivity: z3.number({ error: "gestureSensitivity must be between 0 and 5 (exclusive 0)." }).positive({ error: "gestureSensitivity must be between 0 and 5 (exclusive 0)." }).max(5, { error: "gestureSensitivity must be between 0 and 5 (exclusive 0)." }),
  /** CSS color for reader background. */
  backgroundColor: z3.string({ error: "backgroundColor is required." }).min(1, { error: "backgroundColor is required." }),
  /** Whether images use browser smoothing/filtering. */
  imageSmoothing: z3.boolean({ error: "imageSmoothing must be boolean." }),
  keepScreenOn: z3.boolean({ error: "keepScreenOn must be boolean." }),
  fullscreenOnOpen: z3.boolean({ error: "fullscreenOnOpen must be boolean." }),
  wheelBehavior: wheelBehaviorSchema,
  longStripOptimization: z3.boolean({ error: "longStripOptimization must be boolean." }),
  lowMemoryMode: z3.boolean({ error: "lowMemoryMode must be boolean." }),
  /**
   * A manual switch (metered-connection detection is unverified): only the page
   * being read loads, with no preload, prefetch or decode-ahead.
   */
  dataSaver: z3.boolean({ error: "dataSaver must be boolean." }).default(false),
  /**
   * A strip page taller than this many pixels is split into tiles. `auto` is
   * the reader's value (8192px today).
   */
  tilingThreshold: tilingThresholdSchema.default("auto"),
  /**
   * `auto` shows a page whose decoded long edge exceeds
   * `READER_DISPLAY_DOWNSCALE_AUTO_EDGE_PX` as a smaller copy, to save memory;
   * `off` shows the original. Display only: stored pages are never rewritten.
   */
  displayDownscale: displayDownscaleSchema.default("auto"),
  diagnosticsEnabled: z3.boolean({ error: "diagnosticsEnabled must be boolean." }),
  /**
   * Spread alignment in double layouts: 0 shows the first page alone as a
   * cover, 1 pairs from the first page ("offset by one").
   */
  spreadOffset: spreadOffsetSchema.default(0),
  /**
   * A landscape page in double layouts takes a spread of its own: `isolate`
   * shows it as one page, `split` fills the spread with its two halves.
   */
  widePageMode: widePageModeSchema.default("isolate"),
  /** Strip width as a percentage of the reader; 100 is Auto. */
  maxStripWidthPercent: z3.number({ error: stripWidthMessage }).int({ error: stripWidthMessage }).min(READER_STRIP_WIDTH_MIN_PERCENT, { error: stripWidthMessage }).max(READER_STRIP_WIDTH_AUTO_PERCENT, { error: stripWidthMessage }).default(READER_STRIP_WIDTH_AUTO_PERCENT),
  showPageNumber: z3.boolean({ error: "showPageNumber must be boolean." }).default(true),
  /** Whether reaching the chapter end opens the transition screen. */
  showChapterTransition: z3.boolean({ error: "showChapterTransition must be boolean." }).default(true),
  /**
   * In the continuous strip, how far past the last page's end the reader scrolls,
   * as a percentage of the viewport height, before the next chapter is offered.
   */
  nextChapterThresholdPercent: z3.number({ error: nextChapterThresholdMessage }).int({ error: nextChapterThresholdMessage }).min(0, { error: nextChapterThresholdMessage }).max(100, { error: nextChapterThresholdMessage }).default(READER_NEXT_CHAPTER_THRESHOLD_DEFAULT_PERCENT),
  // Last so a malformed array is reported after the scalar fields, as before.
  keyboardShortcuts: keyboardShortcutListSchema
};
var READER_SETTINGS_KEYS = Object.keys(readerSettingsFields);
var readerSettingsSchema = z3.object(readerSettingsFields, { error: "Reader settings must be an object." }).superRefine((settings, ctx) => {
  if (settings.minZoom > settings.maxZoom) {
    ctx.addIssue({
      code: "custom",
      message: "minZoom cannot exceed maxZoom.",
      path: ["maxZoom"]
    });
  }
});
var LEGACY_UPPER_BOUNDS = {
  preloadAhead: READER_PRELOAD_MAX,
  verticalGapPx: READER_STRIP_GAP_MAX
};
function clampLegacyBounds(input) {
  const clamped = { ...input };
  for (const [key, max] of Object.entries(LEGACY_UPPER_BOUNDS)) {
    const value = clamped[key];
    if (typeof value === "number" && Number.isFinite(value) && value > max) clamped[key] = max;
  }
  return clamped;
}
function isRecord(input) {
  return typeof input === "object" && input !== null && !Array.isArray(input);
}
function validateReaderSettings(input) {
  const result = readerSettingsSchema.safeParse(input);
  if (result.success) return ok(result.data);
  return err(
    createAppError({
      code: "reader.settings.invalid",
      message: result.error.issues[0]?.message ?? "Invalid reader settings."
    })
  );
}
function validateReaderSettingsForBackup(input) {
  if (!isRecord(input)) return validateReaderSettings(input);
  const clamped = clampLegacyBounds(input);
  const strict = validateReaderSettings(clamped);
  if (strict.ok) return strict;
  const { keyboardShortcuts: _stored, ...fields } = clamped;
  const fieldResult = readerSettingsSchema.safeParse({ ...fields, keyboardShortcuts: [] });
  if (!fieldResult.success) return strict;
  return ok({ ...fieldResult.data, keyboardShortcuts: [] });
}

// ../mangaverse/packages/shared/src/theme-definition.ts
var THEME_DEFINITION_SCHEMA_VERSION = 1;
var THEME_SEED_TOKEN_NAMES = [
  "background",
  "foreground",
  "accent",
  "primary",
  "surface",
  "border",
  "readerBackground",
  "destructive",
  "success",
  "warning"
];
var THEME_OVERRIDE_TOKENS = [
  "--background",
  "--foreground",
  "--muted",
  "--muted-foreground",
  "--popover",
  "--popover-foreground",
  "--card",
  "--card-foreground",
  "--border",
  "--input",
  "--primary",
  "--primary-foreground",
  "--secondary",
  "--secondary-foreground",
  "--accent",
  "--accent-foreground",
  "--destructive",
  "--destructive-glass",
  "--destructive-foreground",
  "--success",
  "--success-glass",
  "--warning",
  "--warning-glass",
  "--ring",
  "--reader-background",
  "--sidebar",
  "--sidebar-foreground",
  "--sidebar-border",
  "--sidebar-accent",
  "--sidebar-accent-foreground"
];
var THEME_OVERRIDE_TOKEN_SET = new Set(THEME_OVERRIDE_TOKENS);
var CUSTOM_THEME_ID_PREFIX = "custom:";
function isCustomThemeId(value) {
  return value.startsWith(CUSTOM_THEME_ID_PREFIX) && value.length > CUSTOM_THEME_ID_PREFIX.length;
}
var THEME_RADIUS_ROLES = ["box", "control", "btn", "badge", "glass"];
var THEME_TEXTURES = [
  "none",
  "tone",
  "burst",
  "hatch",
  "sparkle",
  "scanline",
  "grid"
];
var THEME_RADIUS_PATTERN = /^(?:0|\d{1,4}(?:\.\d{1,4})?(?:px|rem))$/;
var THEME_EDGE_WIDTH_PATTERN = /^(?:0\.[5-9]\d{0,3}|[1-3](?:\.\d{1,4})?|4)px$/;
var THEME_SHADOW_CHARACTERS = /^[\w\s#.,%()/-]+$/;
var THEME_SHADOW_FORBIDDEN = /url\(|var\(|env\(|attr\(|image|expression/i;
var THEME_SHADOW_MAX_LENGTH = 240;
function isThemeShadow(value) {
  return typeof value === "string" && value.trim().length > 0 && value.length <= THEME_SHADOW_MAX_LENGTH && THEME_SHADOW_CHARACTERS.test(value) && !THEME_SHADOW_FORBIDDEN.test(value);
}
function isUnitInterval(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1;
}
function validateGeometryShape(value, issues) {
  if (!isPlainObject(value)) {
    issues.push({ path: "geometry", message: "geometry must be an object." });
    return;
  }
  const radius = value["radius"];
  if (!isPlainObject(radius)) {
    issues.push({ path: "geometry.radius", message: "radius must be an object." });
  } else {
    for (const role of THEME_RADIUS_ROLES) {
      const length = radius[role];
      if (typeof length !== "string" || !THEME_RADIUS_PATTERN.test(length)) {
        issues.push({
          path: `geometry.radius.${role}`,
          message: `Radius "${role}" must be a px or rem length.`
        });
      }
    }
  }
  const edgeWidth = value["edgeWidth"];
  if (typeof edgeWidth !== "string" || !THEME_EDGE_WIDTH_PATTERN.test(edgeWidth)) {
    issues.push({ path: "geometry.edgeWidth", message: "edgeWidth must be 0.5px to 4px." });
  }
  const texture = value["texture"];
  if (typeof texture !== "string" || !THEME_TEXTURES.includes(texture)) {
    issues.push({
      path: "geometry.texture",
      message: `texture must be one of ${THEME_TEXTURES.join(", ")}.`
    });
  }
}
var MATERIAL_COLOR_KEYS = [
  "surface",
  "surfaceRaised",
  "primarySoft",
  "edge",
  "glassMutedForeground"
];
function validateMaterialShape(value, path, issues) {
  if (!isPlainObject(value)) {
    issues.push({ path, message: "material must be an object." });
    return;
  }
  for (const key of MATERIAL_COLOR_KEYS) {
    if (!isNonEmptyString(value[key])) {
      issues.push({ path: `${path}.${key}`, message: `"${key}" must be a CSS color string.` });
    }
  }
  const glass = value["glass"];
  if (!isPlainObject(glass)) {
    issues.push({ path: `${path}.glass`, message: "glass must be an object." });
  } else {
    if (!isNonEmptyString(glass["tint"])) {
      issues.push({
        path: `${path}.glass.tint`,
        message: "glass tint must be a CSS color string."
      });
    }
    for (const tier of ["thin", "regular", "thick"]) {
      if (!isUnitInterval(glass[tier])) {
        issues.push({ path: `${path}.glass.${tier}`, message: "Glass alpha must be 0 to 1." });
      }
    }
  }
  const elevation = value["elevation"];
  if (!Array.isArray(elevation) || elevation.length !== 4) {
    issues.push({ path: `${path}.elevation`, message: "elevation must list four shadows." });
  } else {
    elevation.forEach((shadow, index) => {
      if (!isThemeShadow(shadow)) {
        issues.push({
          path: `${path}.elevation.${index}`,
          message: "Elevation must be a box-shadow of lengths and colors."
        });
      }
    });
  }
}
function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}
function validateThemeDefinitionShape(input) {
  const issues = [];
  if (!isPlainObject(input)) {
    return {
      ok: false,
      error: createAppError({
        code: "theme.invalid",
        message: "Theme definition must be an object."
      }),
      issues: [{ path: "", message: "Theme definition must be an object." }]
    };
  }
  if (input["schemaVersion"] !== THEME_DEFINITION_SCHEMA_VERSION) {
    issues.push({
      path: "schemaVersion",
      message: `Expected schemaVersion ${THEME_DEFINITION_SCHEMA_VERSION}.`
    });
  }
  if (!isNonEmptyString(input["id"])) {
    issues.push({ path: "id", message: "Theme id is required." });
  } else if (!isCustomThemeId(input["id"])) {
    issues.push({
      path: "id",
      message: 'Only custom themes can be stored; the id must start with "custom:".'
    });
  }
  if (!isNonEmptyString(input["name"])) {
    issues.push({ path: "name", message: "Theme name is required." });
  }
  if (input["basedOn"] !== void 0 && !isNonEmptyString(input["basedOn"])) {
    issues.push({ path: "basedOn", message: "basedOn must be a non-empty string." });
  }
  if (input["geometry"] !== void 0) {
    validateGeometryShape(input["geometry"], issues);
  }
  for (const appearance of ["light", "dark"]) {
    const value = input[appearance];
    if (!isPlainObject(value)) {
      issues.push({ path: appearance, message: `${appearance} appearance is required.` });
      continue;
    }
    const seeds = value["seeds"];
    if (!isPlainObject(seeds)) {
      issues.push({ path: `${appearance}.seeds`, message: "seeds must be an object." });
    } else {
      for (const name of THEME_SEED_TOKEN_NAMES) {
        if (!isNonEmptyString(seeds[name])) {
          issues.push({
            path: `${appearance}.seeds.${name}`,
            message: `Seed "${name}" must be a CSS color string.`
          });
        }
      }
    }
    const overrides = value["overrides"];
    if (overrides !== void 0) {
      if (!isPlainObject(overrides)) {
        issues.push({ path: `${appearance}.overrides`, message: "overrides must be an object." });
      } else {
        for (const [token, color] of Object.entries(overrides)) {
          if (!THEME_OVERRIDE_TOKEN_SET.has(token)) {
            issues.push({
              path: `${appearance}.overrides.${token}`,
              message: `Override token "${token}" is not allow-listed.`
            });
            continue;
          }
          if (!isNonEmptyString(color)) {
            issues.push({
              path: `${appearance}.overrides.${token}`,
              message: "Override values must be CSS color strings."
            });
          }
        }
      }
    }
    if (value["material"] !== void 0) {
      validateMaterialShape(value["material"], `${appearance}.material`, issues);
    }
  }
  if (issues.length > 0) {
    const [first] = issues;
    return {
      ok: false,
      error: createAppError({
        code: "theme.invalid",
        message: `${first?.path === "" ? "" : `${first?.path}: `}${first?.message ?? "Invalid theme definition."}`,
        details: { path: first?.path ?? "" }
      }),
      issues
    };
  }
  return { ok: true, value: input, issues: [] };
}
function normalizeThemeGeometry(geometry) {
  return {
    radius: Object.fromEntries(
      THEME_RADIUS_ROLES.map((role) => [role, geometry.radius[role]])
    ),
    edgeWidth: geometry.edgeWidth,
    texture: geometry.texture
  };
}
function normalizeThemeMaterial(material) {
  return {
    surface: material.surface,
    surfaceRaised: material.surfaceRaised,
    primarySoft: material.primarySoft,
    edge: material.edge,
    glassMutedForeground: material.glassMutedForeground,
    glass: {
      tint: material.glass.tint,
      thin: material.glass.thin,
      regular: material.glass.regular,
      thick: material.glass.thick
    },
    elevation: [
      material.elevation[0],
      material.elevation[1],
      material.elevation[2],
      material.elevation[3]
    ]
  };
}
function normalizeThemeDefinitionShape(input) {
  const appearance = (value) => ({
    seeds: Object.fromEntries(
      THEME_SEED_TOKEN_NAMES.map((name) => [name, value.seeds[name]])
    ),
    ...value.overrides !== void 0 ? {
      overrides: Object.fromEntries(
        Object.entries(value.overrides).map(([token, color]) => [token, color])
      )
    } : {},
    ...value.material !== void 0 ? { material: normalizeThemeMaterial(value.material) } : {}
  });
  return {
    schemaVersion: THEME_DEFINITION_SCHEMA_VERSION,
    id: input.id,
    name: input.name,
    ...input.basedOn !== void 0 ? { basedOn: input.basedOn } : {},
    ...input.geometry !== void 0 ? { geometry: normalizeThemeGeometry(input.geometry) } : {},
    light: appearance(input.light),
    dark: appearance(input.dark)
  };
}

// ../mangaverse/packages/shared/src/app-settings.ts
import { z as z4 } from "zod";
var DEFAULT_IMAGE_CACHE_LIMIT_BYTES = 524288e3;
var MIN_IMAGE_CACHE_LIMIT_BYTES = 52428800;
var MAX_IMAGE_CACHE_LIMIT_BYTES = 10737418240;
var UI_LOCALE_PATTERN = /^[a-z]{2,3}(?:-[A-Z][a-z]{3})?(?:-(?:[A-Z]{2}|\d{3}))?$/;
var localeMessage = "locale must be system or a valid locale code.";
var imageCacheLimitBytesMessage = "imageCacheLimitBytes must be a number within the allowed cache size range.";
var dnsUrlMessage = "Enter a valid HTTPS DNS-over-HTTPS URL without credentials or a fragment.";
var dnsResolverSchema = z4.enum(["system", "cloudflare", "google", "quad9", "custom"], {
  error: "Choose a supported DNS resolver."
});
var dnsSettingsFields = {
  dnsResolver: dnsResolverSchema.default("system"),
  dnsCustomUrl: z4.string({ error: dnsUrlMessage }).trim().max(2048, { error: dnsUrlMessage }).refine((value) => {
    if (value === "") return true;
    if (!/^https:\/\//i.test(value) || /[\s\\{}#]/.test(value)) return false;
    const url2 = URL.parse(value);
    return url2 !== null && url2.username === "" && url2.password === "";
  }, dnsUrlMessage).default("")
};
function checkDnsSettings(value, context) {
  if (value.dnsResolver === "custom" && value.dnsCustomUrl === "") {
    context.addIssue({
      code: "custom",
      path: ["dnsCustomUrl"],
      message: "Enter the HTTPS URL for the custom DNS resolver."
    });
  }
}
var dnsSettingsSchema = z4.strictObject(dnsSettingsFields).superRefine(checkDnsSettings);
var appSettingsSchema = z4.object(
  {
    explicitContent: z4.boolean({ error: "explicitContent must be boolean." }),
    showProviderErrors: z4.boolean({ error: "showProviderErrors must be boolean." }),
    /**
     * One atomic value: `all`, or an ordered `only` list. Read from the legacy
     * `preferredLanguages` array when an older build wrote the blob.
     */
    contentLanguages: contentSelectionSchema,
    lowMemoryMode: z4.boolean({ error: "lowMemoryMode must be boolean." }),
    reduceMotion: z4.boolean({ error: "reduceMotion must be boolean." }).default(false),
    reduceTransparency: z4.boolean({ error: "reduceTransparency must be boolean." }).default(false),
    /** Turns off single-character (no-modifier) shortcuts for WCAG 2.1.4. */
    suspendCharacterShortcuts: z4.boolean({ error: "suspendCharacterShortcuts must be boolean." }).default(false),
    /**
     * Reading recap is opt-in and local-only (owner decision O8c). Missing in a
     * blob saved before the feature existed, which reads as off. Device-only:
     * it stays out of sync and backups, so each device opts in separately.
     */
    readingRecapEnabled: z4.boolean({ error: "readingRecapEnabled must be boolean." }).default(false),
    imageCacheLimitBytes: z4.number({ error: imageCacheLimitBytesMessage }).min(MIN_IMAGE_CACHE_LIMIT_BYTES, { error: imageCacheLimitBytesMessage }).max(MAX_IMAGE_CACHE_LIMIT_BYTES, { error: imageCacheLimitBytesMessage }),
    locale: z4.union(
      [
        z4.literal("system"),
        z4.string({ error: localeMessage }).regex(UI_LOCALE_PATTERN, { error: localeMessage })
      ],
      { error: localeMessage }
    ),
    ...dnsSettingsFields
  },
  { error: "App settings must be an object." }
).superRefine(checkDnsSettings);
var BACKUP_APP_SETTING_KEYS = [
  "explicitContent",
  "showProviderErrors",
  "contentLanguages",
  "reduceMotion",
  "reduceTransparency",
  "suspendCharacterShortcuts",
  "locale"
];
function shareableAppSettings(settings) {
  return {
    explicitContent: settings.explicitContent,
    showProviderErrors: settings.showProviderErrors,
    contentLanguages: settings.contentLanguages,
    reduceMotion: settings.reduceMotion,
    reduceTransparency: settings.reduceTransparency,
    suspendCharacterShortcuts: settings.suspendCharacterShortcuts,
    locale: settings.locale
  };
}
function validateBackupAppSettings(input) {
  if (!isPlainObject(input)) {
    return err(
      createAppError({
        code: "app.settings.invalid",
        message: "App settings must be an object."
      })
    );
  }
  const raw = input;
  const hasOwn = (key) => Object.hasOwn(raw, key);
  const candidate = { ...getDefaultAppSettings() };
  for (const key of BACKUP_APP_SETTING_KEYS) {
    if (hasOwn(key)) candidate[key] = raw[key];
  }
  if (!hasOwn("contentLanguages") && hasOwn("preferredLanguages")) {
    const { contentLanguages: _defaultSelection, ...rest } = candidate;
    const legacy = legacyContentSelection(raw["preferredLanguages"]);
    if (legacy === void 0) {
      return err(
        createAppError({
          code: "app.settings.invalid",
          message: "preferredLanguages must be a non-empty list of valid language codes."
        })
      );
    }
    return finishBackupAppSettings({ ...rest, contentLanguages: legacy });
  }
  if (hasOwn("contentLanguages")) {
    const strict = parseStrictContentSelection(raw["contentLanguages"]);
    if (strict === void 0) {
      return err(
        createAppError({
          code: "app.settings.invalid",
          message: "contentLanguages must be all languages or a non-empty bounded list of language codes."
        })
      );
    }
    candidate["contentLanguages"] = strict;
  }
  return finishBackupAppSettings(candidate);
}
function finishBackupAppSettings(candidate) {
  const parsed = validateAppSettings(candidate);
  if (!parsed.ok) return err(parsed.error);
  return ok(shareableAppSettings(parsed.value));
}
function getDefaultAppSettings() {
  return {
    explicitContent: false,
    showProviderErrors: true,
    // A never-chosen profile accepts every verified translation. An explicit
    // app choice (including a migrated legacy ['en']) is stored and applies.
    contentLanguages: { kind: "all" },
    lowMemoryMode: false,
    reduceMotion: false,
    reduceTransparency: false,
    suspendCharacterShortcuts: false,
    readingRecapEnabled: false,
    locale: "system",
    imageCacheLimitBytes: DEFAULT_IMAGE_CACHE_LIMIT_BYTES,
    dnsResolver: "system",
    dnsCustomUrl: ""
  };
}
function adaptStoredAppSettings(input) {
  if (typeof input !== "object" || input === null || Array.isArray(input)) return input;
  const { preferredLanguages, ...rest } = input;
  const legacy = legacyContentSelection(preferredLanguages);
  if (rest["contentLanguages"] === void 0 && legacy !== void 0) {
    rest["contentLanguages"] = legacy;
  }
  return rest;
}
function validateAppSettings(input) {
  const result = appSettingsSchema.safeParse(adaptStoredAppSettings(input));
  if (result.success) return ok(result.data);
  return err(
    createAppError({
      code: "app.settings.invalid",
      message: result.error.issues[0]?.message ?? "Invalid app settings."
    })
  );
}

// ../mangaverse/packages/shared/src/library.ts
function toCategoryId(id) {
  return id;
}
var defaultLibraryCollator = new Intl.Collator("en", { numeric: true });

// ../mangaverse/packages/shared/src/library-shelves.ts
var LIBRARY_SHELF_PREDICATE_VERSION = 2;
var LIBRARY_SHELF_RULE_FIELDS = [
  "query",
  "category",
  "status",
  "favorite",
  "provider",
  "unreadCount",
  "progress"
];
var LIBRARY_FILTER_KEYS = /* @__PURE__ */ new Set([
  "query",
  "categoryIds",
  "statuses",
  "favoritesOnly",
  "providerIds"
]);
var LIBRARY_STATUSES = /* @__PURE__ */ new Set([
  "reading",
  "completed",
  "on_hold",
  "dropped",
  "planned"
]);
var LIBRARY_SHELF_UNREAD_MAX = 1e6;
function invalidFilter(message, path) {
  return createAppError({
    code: "library.view.filter_invalid",
    message,
    ...path === void 0 ? {} : { details: { path } }
  });
}
function invalidPredicate(message, path) {
  return createAppError({
    code: "library.shelf.predicate_invalid",
    message,
    ...path === void 0 ? {} : { details: { path } }
  });
}
function isNonEmptyString2(value) {
  return typeof value === "string" && value.length > 0;
}
function validateStringList(value, path) {
  if (!Array.isArray(value) || !value.every(isNonEmptyString2)) {
    return err(invalidFilter(`${path} must be an array of non-empty strings.`, path));
  }
  return ok([...new Set(value)]);
}
function validateLibraryFilter(input) {
  if (!isPlainObject(input)) {
    return err(invalidFilter("Library filter must be an object."));
  }
  for (const key of Object.keys(input)) {
    if (!LIBRARY_FILTER_KEYS.has(key)) {
      return err(invalidFilter(`Unknown library filter field "${key}".`, `filter.${key}`));
    }
  }
  const result = {};
  if (input["query"] !== void 0) {
    if (typeof input["query"] !== "string") {
      return err(invalidFilter("Library query must be a string.", "filter.query"));
    }
    const query = input["query"].trim();
    if (query.length > 0) result.query = query;
  }
  if (input["categoryIds"] !== void 0) {
    const list = validateStringList(input["categoryIds"], "filter.categoryIds");
    if (!list.ok) return list;
    if (list.value.length > 0) result.categoryIds = list.value.map((id) => toCategoryId(id));
  }
  if (input["statuses"] !== void 0) {
    const raw = input["statuses"];
    if (!Array.isArray(raw) || !raw.every(
      (value) => typeof value === "string" && LIBRARY_STATUSES.has(value)
    )) {
      return err(
        invalidFilter(
          "Library statuses must be an array of known library statuses.",
          "filter.statuses"
        )
      );
    }
    const unique = [...new Set(raw)];
    if (unique.length > 0) result.statuses = unique;
  }
  if (input["favoritesOnly"] !== void 0) {
    if (typeof input["favoritesOnly"] !== "boolean") {
      return err(invalidFilter("Library favoritesOnly must be a boolean.", "filter.favoritesOnly"));
    }
    if (input["favoritesOnly"]) result.favoritesOnly = true;
  }
  if (input["providerIds"] !== void 0) {
    const list = validateStringList(input["providerIds"], "filter.providerIds");
    if (!list.ok) return list;
    if (list.value.length > 0) result.providerIds = list.value.map((id) => toProviderId(id));
  }
  return ok(result);
}
function sortedUnique(values) {
  return [...new Set(values)].sort((left, right) => left < right ? -1 : left > right ? 1 : 0);
}
function ruleKey(rule) {
  return JSON.stringify(rule);
}
function canonicalizeLibraryShelfRules(match, rules) {
  const byKey = /* @__PURE__ */ new Map();
  for (const rule of rules) byKey.set(ruleKey(rule), rule);
  const sorted = [...byKey.entries()].sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0).map(([, rule]) => rule);
  return {
    version: LIBRARY_SHELF_PREDICATE_VERSION,
    match: sorted.length === 0 ? "all" : match,
    rules: sorted
  };
}
function libraryFilterToShelfPredicate(filter) {
  const rules = [];
  const query = filter.query?.trim() ?? "";
  if (query.length > 0) rules.push({ field: "query", op: "contains", value: query });
  if (filter.categoryIds !== void 0 && filter.categoryIds.length > 0) {
    rules.push({
      field: "category",
      op: "in",
      values: sortedUnique(filter.categoryIds)
    });
  }
  if (filter.statuses !== void 0 && filter.statuses.length > 0) {
    rules.push({
      field: "status",
      op: "in",
      values: sortedUnique(filter.statuses)
    });
  }
  if (filter.favoritesOnly === true) {
    rules.push({ field: "favorite", op: "is", value: true });
  }
  if (filter.providerIds !== void 0 && filter.providerIds.length > 0) {
    rules.push({
      field: "provider",
      op: "in",
      values: sortedUnique(filter.providerIds)
    });
  }
  return canonicalizeLibraryShelfRules("all", rules);
}
function hasOnlyKeys(input, allowed) {
  const allowedSet = new Set(allowed);
  for (const key of Object.keys(input)) {
    if (!allowedSet.has(key)) return key;
  }
  return void 0;
}
function validateRule(input, index) {
  const path = `predicate.rules.${index}`;
  if (!isPlainObject(input)) {
    return err(invalidPredicate("Smart shelf rule must be an object.", path));
  }
  const field = input["field"];
  if (typeof field !== "string" || !LIBRARY_SHELF_RULE_FIELDS.includes(field)) {
    return err(
      invalidPredicate(`Unknown smart shelf rule field "${String(field)}".`, `${path}.field`)
    );
  }
  switch (field) {
    case "query": {
      const extra = hasOnlyKeys(input, ["field", "op", "value"]);
      if (extra !== void 0) {
        return err(
          invalidPredicate(`Unknown smart shelf rule field "${extra}".`, `${path}.${extra}`)
        );
      }
      if (input["op"] !== "contains") {
        return err(
          invalidPredicate(
            `Unknown smart shelf operator "${String(input["op"])}" for query.`,
            `${path}.op`
          )
        );
      }
      if (typeof input["value"] !== "string") {
        return err(invalidPredicate("Smart shelf query value must be text.", `${path}.value`));
      }
      const value = input["value"].trim();
      if (value.length === 0) {
        return err(invalidPredicate("Smart shelf query value cannot be empty.", `${path}.value`));
      }
      return ok({ field: "query", op: "contains", value });
    }
    case "category": {
      const extra = hasOnlyKeys(input, ["field", "op", "values"]);
      if (extra !== void 0) {
        return err(
          invalidPredicate(`Unknown smart shelf rule field "${extra}".`, `${path}.${extra}`)
        );
      }
      if (input["op"] !== "in" && input["op"] !== "not_in") {
        return err(
          invalidPredicate(
            `Unknown smart shelf operator "${String(input["op"])}" for category.`,
            `${path}.op`
          )
        );
      }
      const list = validateRuleStringValues(input["values"], `${path}.values`);
      if (!list.ok) return list;
      return ok({ field: "category", op: input["op"], values: list.value.map(toCategoryId) });
    }
    case "status": {
      const extra = hasOnlyKeys(input, ["field", "op", "values"]);
      if (extra !== void 0) {
        return err(
          invalidPredicate(`Unknown smart shelf rule field "${extra}".`, `${path}.${extra}`)
        );
      }
      if (input["op"] !== "in" && input["op"] !== "not_in") {
        return err(
          invalidPredicate(
            `Unknown smart shelf operator "${String(input["op"])}" for status.`,
            `${path}.op`
          )
        );
      }
      const raw = input["values"];
      if (!Array.isArray(raw) || raw.length === 0 || !raw.every(
        (value) => typeof value === "string" && LIBRARY_STATUSES.has(value)
      )) {
        return err(
          invalidPredicate(
            "Smart shelf status rule needs at least one known status.",
            `${path}.values`
          )
        );
      }
      return ok({ field: "status", op: input["op"], values: sortedUnique(raw) });
    }
    case "favorite": {
      const extra = hasOnlyKeys(input, ["field", "op", "value"]);
      if (extra !== void 0) {
        return err(
          invalidPredicate(`Unknown smart shelf rule field "${extra}".`, `${path}.${extra}`)
        );
      }
      if (input["op"] !== "is") {
        return err(
          invalidPredicate(
            `Unknown smart shelf operator "${String(input["op"])}" for favorite.`,
            `${path}.op`
          )
        );
      }
      if (typeof input["value"] !== "boolean") {
        return err(
          invalidPredicate("Smart shelf favorite value must be true or false.", `${path}.value`)
        );
      }
      return ok({ field: "favorite", op: "is", value: input["value"] });
    }
    case "provider": {
      const extra = hasOnlyKeys(input, ["field", "op", "values"]);
      if (extra !== void 0) {
        return err(
          invalidPredicate(`Unknown smart shelf rule field "${extra}".`, `${path}.${extra}`)
        );
      }
      if (input["op"] !== "in" && input["op"] !== "not_in") {
        return err(
          invalidPredicate(
            `Unknown smart shelf operator "${String(input["op"])}" for provider.`,
            `${path}.op`
          )
        );
      }
      const list = validateRuleStringValues(input["values"], `${path}.values`);
      if (!list.ok) return list;
      return ok({ field: "provider", op: input["op"], values: list.value.map(toProviderId) });
    }
    case "unreadCount": {
      const extra = hasOnlyKeys(input, ["field", "op", "value"]);
      if (extra !== void 0) {
        return err(
          invalidPredicate(`Unknown smart shelf rule field "${extra}".`, `${path}.${extra}`)
        );
      }
      if (input["op"] !== "gte" && input["op"] !== "lte") {
        return err(
          invalidPredicate(
            `Unknown smart shelf operator "${String(input["op"])}" for unreadCount.`,
            `${path}.op`
          )
        );
      }
      const value = input["value"];
      if (typeof value !== "number" || !Number.isInteger(value) || value < 0 || value > LIBRARY_SHELF_UNREAD_MAX) {
        return err(
          invalidPredicate(
            `Smart shelf unreadCount value must be a whole number from 0 to ${LIBRARY_SHELF_UNREAD_MAX}.`,
            `${path}.value`
          )
        );
      }
      return ok({ field: "unreadCount", op: input["op"], value });
    }
    case "progress": {
      const extra = hasOnlyKeys(input, ["field", "op", "value"]);
      if (extra !== void 0) {
        return err(
          invalidPredicate(`Unknown smart shelf rule field "${extra}".`, `${path}.${extra}`)
        );
      }
      if (input["op"] !== "gte" && input["op"] !== "lte") {
        return err(
          invalidPredicate(
            `Unknown smart shelf operator "${String(input["op"])}" for progress.`,
            `${path}.op`
          )
        );
      }
      const value = input["value"];
      if (typeof value !== "number" || !Number.isInteger(value) || value < 0 || value > 100) {
        return err(
          invalidPredicate(
            "Smart shelf progress value must be a whole number from 0 to 100.",
            `${path}.value`
          )
        );
      }
      return ok({ field: "progress", op: input["op"], value });
    }
  }
  return err(invalidPredicate(`Unknown smart shelf rule field "${field}".`, `${path}.field`));
}
function validateRuleStringValues(raw, path) {
  if (!Array.isArray(raw) || raw.length === 0 || !raw.every((value) => typeof value === "string" && value.length > 0)) {
    return err(
      invalidPredicate("Smart shelf rule values must be a non-empty array of strings.", path)
    );
  }
  return ok(sortedUnique(raw));
}
function validateLibraryShelfPredicate(input) {
  if (!isPlainObject(input)) {
    return err(invalidPredicate("Smart shelf predicate must be an object."));
  }
  if (input["version"] === 1) {
    for (const key of Object.keys(input)) {
      if (key !== "version" && key !== "filter") {
        return err(
          invalidPredicate(`Unknown saved view predicate field "${key}".`, `predicate.${key}`)
        );
      }
    }
    if (input["filter"] === void 0) {
      return err(invalidPredicate("Saved view predicate filter is required.", "predicate.filter"));
    }
    const filter = validateLibraryFilter(input["filter"]);
    if (!filter.ok) {
      const detailPath = filter.error.details?.["path"];
      return err(
        invalidPredicate(
          filter.error.message,
          typeof detailPath === "string" ? detailPath : "predicate.filter"
        )
      );
    }
    return ok(libraryFilterToShelfPredicate(filter.value));
  }
  if (input["version"] !== LIBRARY_SHELF_PREDICATE_VERSION) {
    return err(
      invalidPredicate(
        `Unsupported smart shelf predicate version. Expected ${LIBRARY_SHELF_PREDICATE_VERSION}.`,
        "predicate.version"
      )
    );
  }
  for (const key of Object.keys(input)) {
    if (key !== "version" && key !== "match" && key !== "rules") {
      return err(
        invalidPredicate(`Unknown smart shelf predicate field "${key}".`, `predicate.${key}`)
      );
    }
  }
  const rawMatch = input["match"];
  if (rawMatch !== void 0 && rawMatch !== "all" && rawMatch !== "any") {
    return err(invalidPredicate('Smart shelf match must be "all" or "any".', "predicate.match"));
  }
  const rawRules = input["rules"];
  if (rawRules !== void 0 && !Array.isArray(rawRules)) {
    return err(invalidPredicate("Smart shelf rules must be an array.", "predicate.rules"));
  }
  const rules = [];
  for (const [index, rawRule] of (rawRules ?? []).entries()) {
    const rule = validateRule(rawRule, index);
    if (!rule.ok) return rule;
    rules.push(rule.value);
  }
  return ok(canonicalizeLibraryShelfRules(rawMatch ?? "all", rules));
}

// ../mangaverse/packages/shared/src/library-views.ts
var LIBRARY_VIEW_NAME_MAX_LENGTH = 64;
function validateLibraryViewName(input) {
  if (typeof input !== "string") {
    return err(
      createAppError({ code: "db.library.view_name_invalid", message: "View name must be text." })
    );
  }
  const name = input.trim();
  if (name.length === 0) {
    return err(
      createAppError({
        code: "db.library.view_name_empty",
        message: "View name cannot be empty."
      })
    );
  }
  if (name.length > LIBRARY_VIEW_NAME_MAX_LENGTH) {
    return err(
      createAppError({
        code: "db.library.view_name_too_long",
        message: `View name must be at most ${LIBRARY_VIEW_NAME_MAX_LENGTH} characters.`
      })
    );
  }
  return ok(name);
}

// ../mangaverse/packages/shared/src/release-events.ts
var ISO_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/;
function normalizeReleaseEventInstant(value) {
  if (typeof value !== "string" || !ISO_INSTANT.test(value)) return void 0;
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) return void 0;
  return new Date(ms).toISOString();
}
function isReleaseEventInstant(value) {
  return normalizeReleaseEventInstant(value) !== void 0;
}

// ../mangaverse/packages/shared/src/extension-install.ts
var MAX_SOURCE_REFERENCE_LOCATOR_LENGTH = 2048;
var MAX_SOURCE_REFERENCE_TEXT_LENGTH = 512;
var MAX_SOURCE_REFERENCE_VERSION_LENGTH = 128;

// ../mangaverse/packages/shared/src/backup-schema.ts
import { z as z5 } from "zod";

// ../mangaverse/packages/shared/src/status-style.ts
var STATUS_STYLES = ["theme-pets", "broken-koma", "hanko-kun"];
var STATUS_ANIMATIONS = ["peek-blink", "panel-slide", "stamp-impact"];
function isStatusStyle(value) {
  return typeof value === "string" && STATUS_STYLES.includes(value);
}
function isStatusAnimation(value) {
  return typeof value === "string" && STATUS_ANIMATIONS.includes(value);
}
function normalizeStatusStyle(value) {
  return isStatusStyle(value) ? value : void 0;
}
function normalizeStatusAnimation(value) {
  return isStatusAnimation(value) ? value : void 0;
}

// ../mangaverse/packages/shared/src/theme-pet.ts
var THEME_PET_IDS = ["pon", "sumi", "kiri", "onimaru", "momo", "kon", "kiko"];
var THEME_PET_AUTO = "auto";
var THEME_APPEARANCE_PREFERENCES = ["light", "dark", "system"];
function isThemePetId(value) {
  return typeof value === "string" && THEME_PET_IDS.includes(value);
}
function isThemeAppearancePreference(value) {
  return typeof value === "string" && THEME_APPEARANCE_PREFERENCES.includes(value);
}
function normalizeThemePetPreference(value) {
  if (value === void 0 || value === null) return void 0;
  if (value === THEME_PET_AUTO) return THEME_PET_AUTO;
  return isThemePetId(value) ? value : THEME_PET_AUTO;
}

// ../mangaverse/packages/shared/src/backup-schema.ts
var nonEmptyString2 = z5.string().refine((value) => value.trim().length > 0, { error: "Must be a non-empty string." });
var optionalString = nonEmptyString2.exactOptional();
var optionalText2 = z5.string().exactOptional();
var BACKUP_LIMITS = {
  providerIdLength: 256,
  releaseIdLength: 256,
  providerChapterIdLength: 1024,
  sourceReferenceLocatorLength: MAX_SOURCE_REFERENCE_LOCATOR_LENGTH,
  sourceReferenceTextLength: MAX_SOURCE_REFERENCE_TEXT_LENGTH,
  sourceReferenceVersionLength: MAX_SOURCE_REFERENCE_VERSION_LENGTH
};
var boundedNonEmptyString = (max, message) => z5.string({ error: message }).max(max, { error: message }).refine((value) => value.trim().length > 0, { error: message });
var webUrl = z5.url({ protocol: /^https?$/, error: "Must be an http(s) URL." });
var publicWebUrl = webUrl.max(MAX_SOURCE_REFERENCE_LOCATOR_LENGTH, {
  error: `Public locator must be at most ${MAX_SOURCE_REFERENCE_LOCATOR_LENGTH} characters.`
}).refine(
  (value) => {
    const parsed = URL.parse(value);
    return parsed !== null && parsed.username === "" && parsed.password === "" && parsed.search === "" && parsed.hash === "" && parsed.pathname === "/";
  },
  {
    error: "Must be a public origin-root http(s) URL without credentials, query, fragment or path."
  }
);
var mangaTitleSchema = z5.object({
  locale: optionalString,
  value: nonEmptyString2
});
var mangaPersonSchema = z5.object({
  name: nonEmptyString2,
  role: optionalText2
});
var mangaTagSchema = z5.object({
  id: optionalString,
  label: nonEmptyString2,
  namespace: optionalText2
});
var providerMappingSchema = z5.object({
  id: nonEmptyString2,
  providerId: nonEmptyString2,
  providerMangaId: nonEmptyString2,
  providerTitle: optionalText2,
  providerUrl: optionalText2,
  lastSyncedAt: optionalText2
});
var userTitleOverrideSchema = z5.object({
  title: optionalText2,
  coverImageUrl: optionalText2,
  rating: z5.number().exactOptional(),
  notes: optionalText2
});
var trackingLinkSchema = z5.object({
  service: nonEmptyString2,
  externalId: nonEmptyString2,
  externalUrl: optionalText2,
  lastSyncedAt: optionalText2
});
var mangaIdentitySchema = z5.object({
  id: nonEmptyString2,
  canonicalTitle: nonEmptyString2,
  alternativeTitles: z5.array(mangaTitleSchema),
  authors: z5.array(mangaPersonSchema),
  artists: z5.array(mangaPersonSchema),
  tags: z5.array(mangaTagSchema),
  status: z5.enum([
    "ongoing",
    "completed",
    "hiatus",
    "cancelled",
    "unknown"
  ]),
  contentRating: z5.enum([
    "unknown",
    "safe",
    "suggestive",
    "mature",
    "explicit"
  ]),
  language: optionalText2,
  providerMappings: z5.array(providerMappingSchema),
  defaultProviderMappingId: nonEmptyString2,
  preferredChapterSourceId: optionalString,
  description: optionalText2,
  coverImageUrl: optionalText2,
  merged: z5.boolean(),
  mergedFromIds: z5.array(nonEmptyString2).exactOptional(),
  userOverrides: userTitleOverrideSchema.exactOptional(),
  trackingLinks: z5.array(trackingLinkSchema).exactOptional(),
  createdAt: optionalText2,
  updatedAt: optionalText2
});
var libraryEntrySchema = z5.object({
  id: nonEmptyString2,
  mangaId: nonEmptyString2,
  favorite: z5.boolean(),
  categoryIds: z5.array(nonEmptyString2),
  status: z5.enum(["reading", "completed", "on_hold", "dropped", "planned"]),
  unreadCount: z5.number().int().nonnegative(),
  lastReadChapterId: optionalString,
  activeProviderMappingId: optionalString,
  progressPercent: z5.number().exactOptional(),
  notes: optionalText2,
  addedAt: optionalText2,
  updatedAt: optionalText2
});
var categorySchema = z5.object({
  id: nonEmptyString2,
  name: nonEmptyString2,
  color: optionalText2,
  pinned: z5.boolean().exactOptional(),
  sortIndex: z5.number().int().exactOptional(),
  createdAt: optionalText2,
  updatedAt: optionalText2
});
var readingProgressSchema = z5.object({
  readPercent: z5.number().min(0).max(100),
  lastPageIndex: z5.number().int().nonnegative(),
  completed: z5.boolean(),
  startedAt: optionalText2,
  updatedAt: optionalText2
});
var chapterReadStateSchema = z5.object({
  chapterId: nonEmptyString2,
  mangaId: nonEmptyString2,
  providerMappingId: optionalString,
  progress: readingProgressSchema
});
var readingHistorySchema = z5.object({
  id: nonEmptyString2,
  mangaId: nonEmptyString2,
  chapterId: nonEmptyString2,
  readAt: nonEmptyString2,
  providerMappingId: optionalString
});
var migrationHistorySchema = z5.object({
  id: nonEmptyString2,
  mangaId: nonEmptyString2,
  sourceProviderId: nonEmptyString2,
  sourceProviderMangaId: nonEmptyString2,
  targetProviderId: nonEmptyString2,
  targetProviderMangaId: nonEmptyString2,
  completedAt: nonEmptyString2,
  notes: optionalText2,
  batchId: optionalString,
  previousDefaultMappingId: optionalString,
  previousActiveMappingId: optionalString
});
var extensionWarningSchema = z5.object({
  code: nonEmptyString2,
  message: nonEmptyString2,
  severity: z5.enum(["info", "warning", "error"]).exactOptional()
});
var providerManifestSchema2 = z5.custom(
  // The manifest has a dedicated validator; reusing it keeps one rule set instead
  // of duplicating capability, permission and platform checks here.
  (value) => validateProviderManifest(value).ok,
  { error: "Extension manifest failed validation." }
);
var installedExtensionSchema = z5.object({
  id: nonEmptyString2,
  manifest: providerManifestSchema2,
  sourceUrl: webUrl,
  manifestUrl: optionalText2,
  registryUrl: optionalText2,
  checksum: optionalText2,
  installedVersion: nonEmptyString2,
  enabled: z5.boolean(),
  installedAt: nonEmptyString2,
  updatedAt: optionalText2,
  state: z5.enum(["pending", "installing", "installed", "disabled", "failed", "uninstalled"]),
  health: z5.enum(["ok", "degraded", "broken", "unknown"]),
  warnings: z5.array(extensionWarningSchema)
});
var providerSnapshotLegacySchema = z5.object({
  providerId: nonEmptyString2,
  label: optionalText2,
  settings: z5.record(z5.string(), z5.unknown())
});
function fromValidator(validate, issuePath) {
  return z5.unknown().default(void 0).transform((value, ctx) => {
    const result = validate(value);
    if (!result.ok) {
      ctx.addIssue({
        code: "custom",
        message: result.error.message,
        ...issuePath !== void 0 ? { path: [...issuePath(result.error)] } : {}
      });
      return z5.NEVER;
    }
    return result.value;
  });
}
var readerSettingsSchema2 = fromValidator(validateReaderSettingsForBackup);
var appSettingsBackupSchema = fromValidator(validateBackupAppSettings).exactOptional();
var themeSettingsSchema = z5.object({
  themeId: optionalString,
  // Backups written before the themeId migration carry `presetId`; both map to themeId.
  presetId: optionalString,
  dark: z5.boolean(),
  // Optional additions (redesign foundation): older backups omit both and still parse.
  appearance: z5.unknown().optional(),
  pet: z5.unknown().optional(),
  statusStyle: z5.unknown().optional(),
  statusAnimation: z5.unknown().optional()
}).transform((value, ctx) => {
  const themeId = value.themeId ?? value.presetId;
  if (themeId === void 0) {
    ctx.addIssue({ code: "custom", message: "themeId is required." });
    return z5.NEVER;
  }
  const appearance = isThemeAppearancePreference(value.appearance) ? value.appearance : void 0;
  const pet = normalizeThemePetPreference(value.pet);
  const statusStyle = normalizeStatusStyle(value.statusStyle);
  const statusAnimation = normalizeStatusAnimation(value.statusAnimation);
  return {
    themeId,
    dark: value.dark,
    ...appearance !== void 0 ? { appearance } : {},
    ...pet !== void 0 ? { pet } : {},
    ...statusStyle !== void 0 ? { statusStyle } : {},
    ...statusAnimation !== void 0 ? { statusAnimation } : {}
  };
});
function validateThemeDefinitions(input) {
  if (input === void 0) {
    return ok([]);
  }
  if (!Array.isArray(input)) {
    return errorResult("Must be an array.");
  }
  const out = [];
  const seen = /* @__PURE__ */ new Set();
  for (const [index, item] of input.entries()) {
    const result = validateThemeDefinitionShape(item);
    if (!result.ok) {
      const path = `themes.${index}.${result.issues[0]?.path ?? ""}`;
      return errorResult(`${path}: ${result.issues[0]?.message ?? "Invalid theme."}`, path);
    }
    if (seen.has(result.value.id)) {
      const path = `themes.${index}.id`;
      return errorResult(`${path}: Duplicate theme id "${result.value.id}".`, path);
    }
    seen.add(result.value.id);
    out.push(normalizeThemeDefinitionShape(result.value));
  }
  return ok(out);
}
function errorResult(message, path) {
  return {
    ok: false,
    error: createAppError({
      code: "backup.invalid",
      message,
      ...path !== void 0 ? { details: { path } } : {}
    })
  };
}
var themesSchema = fromValidator(
  validateThemeDefinitions,
  (error) => {
    const path = error.details?.["path"];
    if (path === void 0) return [];
    const segments = String(path).split(".");
    return segments[0] === "themes" ? segments.slice(1) : segments;
  }
);
var legacyBackupChapterSchema = z5.object({
  id: nonEmptyString2,
  mangaId: nonEmptyString2,
  providerMappingId: nonEmptyString2,
  providerId: optionalString,
  providerChapterId: optionalString,
  releaseId: optionalString,
  language: optionalText2,
  title: nonEmptyString2,
  index: z5.number().int(),
  volume: optionalText2,
  publishedAt: optionalText2,
  createdAt: optionalText2,
  updatedAt: optionalText2
});
var legacyBackupDocumentSchema = z5.object({
  schemaVersion: z5.union([z5.literal(1), z5.literal(2), z5.literal(3), z5.literal(4)]),
  metadata: z5.object({
    createdAt: nonEmptyString2,
    appVersion: nonEmptyString2,
    deviceName: optionalText2
  }),
  library: z5.array(libraryEntrySchema),
  mangaIdentities: z5.array(mangaIdentitySchema),
  installedExtensions: z5.array(installedExtensionSchema),
  readerSettings: readerSettingsSchema2,
  providerSettings: z5.object({ providerSnapshots: z5.array(providerSnapshotLegacySchema) }),
  themeSettings: themeSettingsSchema,
  themes: themesSchema,
  appSettings: fromValidator(
    // Live settings validator: adapts pre-S8 preferredLanguages on read.
    validateAppSettings
  ).exactOptional(),
  categories: z5.array(categorySchema).exactOptional(),
  chapters: z5.array(legacyBackupChapterSchema).exactOptional(),
  chapterReadStates: z5.array(chapterReadStateSchema).exactOptional(),
  readingHistory: z5.array(readingHistorySchema).exactOptional(),
  migrationHistory: z5.array(migrationHistorySchema).exactOptional()
});
var boundedProviderId = boundedNonEmptyString(
  BACKUP_LIMITS.providerIdLength,
  `Provider id must be a non-empty string of at most ${BACKUP_LIMITS.providerIdLength} characters.`
);
var chapterLanguageSchema = z5.string({ error: "Chapter language must be a canonical language tag." }).max(MAX_LANGUAGE_TAG_LENGTH, { error: "Chapter language is too long." }).transform((value, ctx) => {
  const normalized = normalizeLanguageTag(value);
  if (normalized === void 0) {
    ctx.addIssue({ code: "custom", message: "Chapter language must be a valid language tag." });
    return z5.NEVER;
  }
  return normalized;
});
var nullableReleaseIdSchema = z5.string({ error: "releaseId must be a non-empty string or null." }).trim().min(1, { error: "releaseId must be a non-empty string or null." }).max(BACKUP_LIMITS.releaseIdLength, {
  error: `releaseId must be at most ${BACKUP_LIMITS.releaseIdLength} characters.`
}).nullable().default(null);
var nullableProviderChapterIdSchema = z5.string({ error: "providerChapterId must be a non-empty string or null." }).trim().min(1, { error: "providerChapterId must be a non-empty string or null." }).max(BACKUP_LIMITS.providerChapterIdLength, {
  error: `providerChapterId must be at most ${BACKUP_LIMITS.providerChapterIdLength} characters.`
}).nullable().default(null);
var backupChapterSchema = z5.object({
  id: nonEmptyString2,
  mangaId: nonEmptyString2,
  providerMappingId: nonEmptyString2,
  providerId: optionalString,
  /** Raw provider request/locator id; distinct from the stable release id. */
  providerChapterId: nullableProviderChapterIdSchema,
  /** Stable provider release identity within the mapping; null for unresolved legacy rows. */
  releaseId: nullableReleaseIdSchema,
  /** Canonical content language, `und` when unknown. */
  language: chapterLanguageSchema,
  title: nonEmptyString2,
  index: z5.number().int(),
  volume: optionalText2,
  publishedAt: optionalText2,
  createdAt: optionalText2,
  updatedAt: optionalText2
});
var strictProviderContentSelectionSchema = z5.unknown().transform((value, ctx) => {
  const parsed = parseStrictProviderContentSelection(value);
  if (parsed === void 0) {
    ctx.addIssue({
      code: "custom",
      message: "Provider content selection must inherit, be all languages, or be a non-empty bounded list of language codes."
    });
    return z5.NEVER;
  }
  return parsed;
});
var providerSnapshotV5Schema = z5.object({
  providerId: boundedProviderId,
  contentSelection: strictProviderContentSelectionSchema
});
var sourceReferenceSchema = z5.strictObject({
  providerId: boundedProviderId,
  name: boundedNonEmptyString(
    MAX_SOURCE_REFERENCE_TEXT_LENGTH,
    `Source name must be a non-empty string of at most ${MAX_SOURCE_REFERENCE_TEXT_LENGTH} characters.`
  ),
  version: boundedNonEmptyString(
    MAX_SOURCE_REFERENCE_VERSION_LENGTH,
    `Source version must be a non-empty string of at most ${MAX_SOURCE_REFERENCE_VERSION_LENGTH} characters.`
  ),
  publisher: boundedNonEmptyString(
    MAX_SOURCE_REFERENCE_TEXT_LENGTH,
    `Source publisher must be a non-empty string of at most ${MAX_SOURCE_REFERENCE_TEXT_LENGTH} characters.`
  ).exactOptional(),
  sourceUrl: publicWebUrl.exactOptional(),
  hasRecipe: z5.boolean().exactOptional()
});
var backupLibraryFilterSchema = z5.unknown().transform((value, ctx) => {
  const result = validateLibraryFilter(value);
  if (!result.ok) {
    ctx.addIssue({ code: "custom", message: result.error.message });
    return z5.NEVER;
  }
  return result.value;
});
var backupLibraryViewNameSchema = z5.unknown().transform((value, ctx) => {
  const result = validateLibraryViewName(value);
  if (!result.ok) {
    ctx.addIssue({ code: "custom", message: result.error.message });
    return z5.NEVER;
  }
  return result.value;
});
var backupLibraryPredicateSchema = z5.unknown().transform((value, ctx) => {
  const result = validateLibraryShelfPredicate(value);
  if (!result.ok) {
    ctx.addIssue({ code: "custom", message: result.error.message });
    return z5.NEVER;
  }
  return result.value;
});
var backupLibraryViewSchema = z5.object({
  id: nonEmptyString2,
  name: backupLibraryViewNameSchema,
  filter: backupLibraryFilterSchema.exactOptional(),
  predicate: backupLibraryPredicateSchema.exactOptional(),
  position: z5.number().int().nonnegative(),
  createdAt: optionalText2,
  updatedAt: optionalText2
}).transform((value, ctx) => {
  const hasFilter = value.filter !== void 0;
  const hasPredicate = value.predicate !== void 0;
  if (hasFilter === hasPredicate) {
    ctx.addIssue({
      code: "custom",
      path: ["filter"],
      message: hasFilter ? "Saved view carries both filter and predicate." : "Saved view filter or predicate is required."
    });
    return z5.NEVER;
  }
  const predicate = hasPredicate ? value.predicate : value.filter === void 0 ? void 0 : libraryFilterToShelfPredicate(value.filter);
  if (predicate === void 0) {
    ctx.addIssue({
      code: "custom",
      path: ["filter"],
      message: "Saved view filter or predicate is required."
    });
    return z5.NEVER;
  }
  return {
    id: value.id,
    name: value.name,
    predicate,
    position: value.position,
    ...value.createdAt !== void 0 ? { createdAt: value.createdAt } : {},
    ...value.updatedAt !== void 0 ? { updatedAt: value.updatedAt } : {}
  };
});
var backupLibraryViewsSchema = z5.array(backupLibraryViewSchema).superRefine((views, ctx) => {
  const seenIds = /* @__PURE__ */ new Set();
  const seenNames = /* @__PURE__ */ new Set();
  for (const [index, view] of views.entries()) {
    if (seenIds.has(view.id)) {
      ctx.addIssue({
        code: "custom",
        path: [index, "id"],
        message: `Duplicate saved view id "${view.id}".`
      });
    }
    seenIds.add(view.id);
    const name = view.name.toLowerCase();
    if (seenNames.has(name)) {
      ctx.addIssue({
        code: "custom",
        path: [index, "name"],
        message: `Duplicate saved view name "${view.name}".`
      });
    }
    seenNames.add(name);
  }
});
var releaseEventInstantSchema = z5.string({ error: "Release event timestamp must be an ISO-8601 instant." }).refine(isReleaseEventInstant, {
  error: "Release event timestamp must be an ISO-8601 instant."
}).transform((value) => normalizeReleaseEventInstant(value) ?? value);
var releaseBaselineInstantSchema = z5.string({ error: "Release baseline timestamp must be an ISO-8601 instant." }).refine(isReleaseEventInstant, {
  error: "Release baseline timestamp must be an ISO-8601 instant."
}).transform((value) => normalizeReleaseEventInstant(value) ?? value);
var backupReleaseEventSchema = z5.object({
  id: nonEmptyString2,
  mangaId: nonEmptyString2,
  chapterId: nonEmptyString2,
  providerId: boundedProviderId.exactOptional(),
  detectedAt: releaseEventInstantSchema,
  seenAt: releaseEventInstantSchema.exactOptional(),
  dismissedAt: releaseEventInstantSchema.exactOptional()
});
var backupReleaseEventsSchema = z5.array(backupReleaseEventSchema).superRefine((events, ctx) => {
  const seenIds = /* @__PURE__ */ new Set();
  const seenChapters = /* @__PURE__ */ new Set();
  for (const [index, event] of events.entries()) {
    if (seenIds.has(event.id)) {
      ctx.addIssue({
        code: "custom",
        path: [index, "id"],
        message: `Duplicate release event id "${event.id}".`
      });
    }
    seenIds.add(event.id);
    if (seenChapters.has(event.chapterId)) {
      ctx.addIssue({
        code: "custom",
        path: [index, "chapterId"],
        message: `Duplicate release event chapter id "${event.chapterId}".`
      });
    }
    seenChapters.add(event.chapterId);
  }
});
var backupReleaseBaselineSchema = z5.object({
  mangaId: nonEmptyString2,
  providerMappingId: nonEmptyString2,
  baselinedAt: releaseBaselineInstantSchema
});
var backupReleaseBaselinesSchema = z5.array(backupReleaseBaselineSchema).superRefine((baselines, ctx) => {
  const seenMappings = /* @__PURE__ */ new Set();
  for (const [index, baseline] of baselines.entries()) {
    if (seenMappings.has(baseline.providerMappingId)) {
      ctx.addIssue({
        code: "custom",
        path: [index, "providerMappingId"],
        message: `Duplicate release baseline for provider mapping "${baseline.providerMappingId}".`
      });
    }
    seenMappings.add(baseline.providerMappingId);
  }
});
var backupDocumentV5Schema = z5.object({
  schemaVersion: z5.literal(5),
  metadata: z5.object({
    createdAt: nonEmptyString2,
    appVersion: nonEmptyString2,
    deviceName: optionalText2
  }),
  library: z5.array(libraryEntrySchema),
  mangaIdentities: z5.array(mangaIdentitySchema),
  sourceReferences: z5.array(sourceReferenceSchema),
  readerSettings: readerSettingsSchema2,
  providerSettings: z5.object({ providerSnapshots: z5.array(providerSnapshotV5Schema) }),
  themeSettings: themeSettingsSchema,
  themes: themesSchema,
  appSettings: appSettingsBackupSchema,
  categories: z5.array(categorySchema).exactOptional(),
  chapters: z5.array(backupChapterSchema).exactOptional(),
  chapterReadStates: z5.array(chapterReadStateSchema).exactOptional(),
  readingHistory: z5.array(readingHistorySchema).exactOptional(),
  migrationHistory: z5.array(migrationHistorySchema).exactOptional(),
  savedViews: backupLibraryViewsSchema.exactOptional(),
  releaseEvents: backupReleaseEventsSchema.exactOptional(),
  releaseBaselines: backupReleaseBaselinesSchema.exactOptional()
});

// ../mangaverse/packages/shared/src/sync/hlc.ts
var HLC_MAX_AHEAD_MS = 5 * 60 * 1e3;
var HLC_MAX_SERVER_OFFSET_MS = 24 * 60 * 60 * 1e3;

// ../mangaverse/packages/shared/src/bounded-json.ts
var MAX_DEPTH = 64;
function utf8ByteLength(value) {
  return new TextEncoder().encode(value).byteLength;
}
function isWhitespace(code) {
  return code === 32 || code === 9 || code === 10 || code === 13;
}
function skipWhitespace(state) {
  while (state.index < state.text.length) {
    const code = state.text.charCodeAt(state.index);
    if (!isWhitespace(code)) return;
    state.index += 1;
  }
}
function fail(state) {
  state.failed = true;
  return void 0;
}
function isDigit(code) {
  return code >= 48 && code <= 57;
}
function hexValue(code) {
  if (code >= 48 && code <= 57) return code - 48;
  if (code >= 65 && code <= 70) return code - 65 + 10;
  if (code >= 97 && code <= 102) return code - 97 + 10;
  return -1;
}
function parseString(state) {
  const text = state.text;
  state.index += 1;
  const parts = [];
  let chunkStart = state.index;
  while (state.index < text.length) {
    const code = text.charCodeAt(state.index);
    if (code === 34) {
      parts.push(text.slice(chunkStart, state.index));
      state.index += 1;
      return parts.join("");
    }
    if (code === 92) {
      parts.push(text.slice(chunkStart, state.index));
      state.index += 1;
      if (state.index >= text.length) return fail(state);
      const escape = text.charCodeAt(state.index);
      state.index += 1;
      if (escape === 34) parts.push('"');
      else if (escape === 92) parts.push("\\");
      else if (escape === 47) parts.push("/");
      else if (escape === 98) parts.push("\b");
      else if (escape === 102) parts.push("\f");
      else if (escape === 110) parts.push("\n");
      else if (escape === 114) parts.push("\r");
      else if (escape === 116) parts.push("	");
      else if (escape === 117) {
        if (state.index + 4 > text.length) return fail(state);
        let unit = 0;
        for (let offset = 0; offset < 4; offset += 1) {
          const digit = hexValue(text.charCodeAt(state.index + offset));
          if (digit < 0) return fail(state);
          unit = unit * 16 + digit;
        }
        state.index += 4;
        parts.push(String.fromCharCode(unit));
      } else {
        return fail(state);
      }
      chunkStart = state.index;
      continue;
    }
    if (code < 32) return fail(state);
    state.index += 1;
  }
  return fail(state);
}
function parseNumber(state) {
  const text = state.text;
  const start = state.index;
  if (text.charCodeAt(state.index) === 45) state.index += 1;
  if (state.index >= text.length) return fail(state);
  const first = text.charCodeAt(state.index);
  if (first === 48) {
    state.index += 1;
  } else if (first >= 49 && first <= 57) {
    state.index += 1;
    while (state.index < text.length && isDigit(text.charCodeAt(state.index))) {
      state.index += 1;
    }
  } else {
    return fail(state);
  }
  if (state.index < text.length && text.charCodeAt(state.index) === 46) {
    state.index += 1;
    if (state.index >= text.length || !isDigit(text.charCodeAt(state.index))) {
      return fail(state);
    }
    while (state.index < text.length && isDigit(text.charCodeAt(state.index))) {
      state.index += 1;
    }
  }
  if (state.index < text.length) {
    const exponent = text.charCodeAt(state.index);
    if (exponent === 101 || exponent === 69) {
      state.index += 1;
      if (state.index < text.length) {
        const sign = text.charCodeAt(state.index);
        if (sign === 43 || sign === 45) state.index += 1;
      }
      if (state.index >= text.length || !isDigit(text.charCodeAt(state.index))) {
        return fail(state);
      }
      while (state.index < text.length && isDigit(text.charCodeAt(state.index))) {
        state.index += 1;
      }
    }
  }
  const value = Number(text.slice(start, state.index));
  return Number.isFinite(value) ? value : fail(state);
}
function parseArray(state, depth) {
  state.index += 1;
  const out = [];
  skipWhitespace(state);
  if (state.text.charCodeAt(state.index) === 93) {
    state.index += 1;
    return out;
  }
  while (!state.failed) {
    const value = parseValue(state, depth + 1);
    if (state.failed) return void 0;
    out.push(value);
    skipWhitespace(state);
    const code = state.text.charCodeAt(state.index);
    if (code === 44) {
      state.index += 1;
      skipWhitespace(state);
      continue;
    }
    if (code === 93) {
      state.index += 1;
      return out;
    }
    return fail(state);
  }
  return void 0;
}
function parseObject(state, depth) {
  state.index += 1;
  const out = {};
  skipWhitespace(state);
  if (state.text.charCodeAt(state.index) === 125) {
    state.index += 1;
    return out;
  }
  while (!state.failed) {
    skipWhitespace(state);
    if (state.text.charCodeAt(state.index) !== 34) return fail(state);
    const key = parseString(state);
    if (state.failed || key === void 0) return void 0;
    skipWhitespace(state);
    if (state.text.charCodeAt(state.index) !== 58) return fail(state);
    state.index += 1;
    const value = parseValue(state, depth + 1);
    if (state.failed) return void 0;
    Object.defineProperty(out, key, {
      value,
      enumerable: true,
      configurable: true,
      writable: true
    });
    skipWhitespace(state);
    const code = state.text.charCodeAt(state.index);
    if (code === 44) {
      state.index += 1;
      continue;
    }
    if (code === 125) {
      state.index += 1;
      return out;
    }
    return fail(state);
  }
  return void 0;
}
function parseValue(state, depth) {
  if (depth > MAX_DEPTH) return fail(state);
  skipWhitespace(state);
  if (state.index >= state.text.length) return fail(state);
  const code = state.text.charCodeAt(state.index);
  if (code === 123) return parseObject(state, depth);
  if (code === 91) return parseArray(state, depth);
  if (code === 34) return parseString(state);
  if (code === 45 || isDigit(code)) return parseNumber(state);
  if (state.text.startsWith("true", state.index)) {
    state.index += 4;
    return true;
  }
  if (state.text.startsWith("false", state.index)) {
    state.index += 5;
    return false;
  }
  if (state.text.startsWith("null", state.index)) {
    state.index += 4;
    return null;
  }
  return fail(state);
}
function parseBoundedJson(text, maxBytes) {
  const bytes = utf8ByteLength(text);
  if (bytes > maxBytes) return { ok: false, reason: "too_large", offset: 0 };
  const state = { text, index: 0, failed: false };
  const value = parseValue(state, 0);
  skipWhitespace(state);
  if (state.failed || state.index !== text.length) {
    return { ok: false, reason: "invalid", offset: state.index };
  }
  return { ok: true, value };
}

// ../mangaverse/packages/shared/src/graphql-query.ts
function isGraphqlDigit(code) {
  return code >= 48 && code <= 57;
}
function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function stripGraphqlStringsAndComments(document) {
  let out = "";
  let index = 0;
  const length = document.length;
  while (index < length) {
    const char = document[index];
    if (char === "#") {
      index += 1;
      while (index < length && document[index] !== "\n" && document[index] !== "\r") {
        index += 1;
      }
      out += " ";
      continue;
    }
    if (char === '"') {
      if (document.startsWith('"""', index)) {
        index += 3;
        let closed = false;
        while (index < length) {
          if (document[index] === "\\" && document.startsWith('"""', index + 1)) {
            index += 4;
            continue;
          }
          if (document.startsWith('"""', index)) {
            index += 3;
            closed = true;
            break;
          }
          index += 1;
        }
        if (!closed) return void 0;
      } else {
        index += 1;
        let closed = false;
        while (index < length) {
          const current = document[index];
          if (current === "\\") {
            if (index + 1 >= length) return void 0;
            index += 2;
            continue;
          }
          if (current === "\n" || current === "\r") return void 0;
          if (current === '"') {
            index += 1;
            closed = true;
            break;
          }
          index += 1;
        }
        if (!closed) return void 0;
      }
      out += " ";
      continue;
    }
    out += char;
    index += 1;
  }
  return out;
}
function dotTokenProblem(code) {
  for (let index = 0; index < code.length; index += 1) {
    if (code[index] !== ".") continue;
    if (code.startsWith("...", index)) {
      return "must not use fragment spreads or inline fragments";
    }
    const before = index > 0 ? code.charCodeAt(index - 1) : 0;
    const after = index + 1 < code.length ? code.charCodeAt(index + 1) : 0;
    if (!isGraphqlDigit(before) || !isGraphqlDigit(after)) {
      return "must not contain malformed dot tokens or fragment spreads";
    }
  }
  return void 0;
}
function graphqlDocumentVariableNames(document) {
  const code = stripGraphqlStringsAndComments(document);
  if (code === void 0) return [];
  const names = [];
  for (const match of code.matchAll(/\$([A-Za-z_][A-Za-z0-9_]*)/g)) {
    const name = match[1];
    if (name !== void 0) names.push(name);
  }
  return names;
}
function readOnlyGraphqlDocumentProblem(document, operationName) {
  const code = stripGraphqlStringsAndComments(document);
  if (code === void 0) return "must be a complete GraphQL query document";
  const trimmed = code.trim();
  if (trimmed.length === 0) return "must be a complete GraphQL query document";
  if (trimmed.startsWith("[")) return "must not be a batched query";
  const spreadProblem = dotTokenProblem(code);
  if (spreadProblem !== void 0) return spreadProblem;
  const withoutVariables = code.replace(/\$[A-Za-z_][A-Za-z0-9_]*/g, "$var");
  if (!new RegExp(`^query\\s+${escapeRegExp(operationName)}\\b`).test(withoutVariables.trim())) {
    return `must start with the named query "${operationName}"`;
  }
  if (/\b(mutation|subscription|fragment)\b/.test(withoutVariables)) {
    return "must be a single read-only query without mutation, subscription or fragment definitions";
  }
  if (/__(schema|type|typename)\b/.test(withoutVariables)) {
    return "must not request GraphQL introspection fields";
  }
  const queryDefinitions = withoutVariables.match(/\bquery\b/g) ?? [];
  if (queryDefinitions.length !== 1) {
    return "must contain exactly one query operation";
  }
  return void 0;
}

// ../mangaverse/packages/extensions-sdk/src/recipe/schema.ts
import * as z6 from "zod";

// ../mangaverse/packages/extensions-sdk/src/recipe/constants.ts
var RECIPE_SCHEMA_VERSION = 2;
var RECIPE_SCHEMA_VERSION_V1 = 1;
var RECIPE_SUPPORTED_SCHEMA_VERSIONS = [
  RECIPE_SCHEMA_VERSION_V1,
  RECIPE_SCHEMA_VERSION
];
var RECIPE_BROWSE_OPERATIONS = ["browseLatest", "browsePopular"];
var RECIPE_OPERATIONS = [
  "search",
  "detail",
  "chapters",
  "pages",
  ...RECIPE_BROWSE_OPERATIONS
];
var RECIPE_TRANSFORMS_V1 = [
  "trim",
  "absolute-url",
  "number",
  "date-iso",
  "strip-html",
  "decode-entities"
];
var RECIPE_TRANSFORMS = [
  ...RECIPE_TRANSFORMS_V1,
  "path-segment",
  "split",
  "replace",
  "base64",
  "base64-decode"
];
var RECIPE_TRANSFORM_STRING_NAMES_V2 = [
  ...RECIPE_TRANSFORMS_V1,
  "path-segment",
  "base64",
  "base64-decode"
];
var RECIPE_PARAM_TYPES = ["string", "integer", "boolean"];
var RECIPE_ALLOWED_HEADERS = ["accept", "accept-language", "user-agent"];
var RECIPE_REQUEST_METHODS = ["GET", "HEAD", "POST"];
var RECIPE_CONTEXT_HEADERS = ["referer", "origin", "user-agent"];
var RECIPE_LIMITS = {
  /** Serialized recipe documents larger than this are rejected before parsing. */
  documentBytes: 64 * 1024,
  /** A response body larger than this is not parsed at all. */
  responseBytes: 2 * 1024 * 1024,
  /** Items one operation may return. More means the recipe selected wrong. */
  items: 250,
  /** Longest string a map field may produce. */
  stringLength: 8 * 1024,
  /** Longest stable release id a chapter map may produce. */
  releaseIdLength: 256,
  /** Path steps (`.key`, `[0]`, `[]`) in one expression. */
  pathSteps: 24,
  /** Characters in a CSS selector. */
  selectorLength: 512,
  /** Compounds (+ separators) in one selector. */
  selectorSteps: 16,
  /** DOM elements a selector walk may visit before it stops. */
  selectorNodes: 2e4,
  /** Total characters a bounded `:contains` predicate may inspect per walk. */
  selectorTextChars: 1e6,
  /** Pseudo-classes allowed in one v2 selector / one compound. */
  selectorPseudos: 8,
  selectorPseudosPerCompound: 4,
  /** Elements a relationship/selection list (`firstWhere`/`sortBy`) may inspect. */
  selectionList: 1e3,
  /** Path/key comparisons one selection expression may make before it fails. */
  selectionComparisons: 2e4,
  /** Characters in a map template. */
  templateLength: 2048,
  /** Named context entries one operation may declare. */
  contextEntries: 16,
  /** Most ordered request steps one v2 operation page may declare (default one). */
  steps: 3,
  /** Longest request URL built from a template. */
  urlLength: 2048,
  /** Longest request header value. */
  headerLength: 512,
  /** Largest POST body a reviewed v2 operation may send. */
  requestBodyBytes: 16 * 1024,
  /** Most fields or GraphQL variables a declared POST body may carry. */
  requestBodyFields: 32,
  /** Longest body field literal or GraphQL document. */
  bodyValueLength: 1024,
  graphqlDocumentLength: 8 * 1024,
  /** Requested result page. */
  page: 1e4,
  /** Requested results per page. */
  pageLimit: 100,
  /**
   * Most repeated values one v2 language grant may put on a request. A larger
   * selection is a typed unsupported mode before any request is made.
   */
  languageValues: 16,
  /**
   * Chapter pages one v2 feed job may fetch. It is the proposal's 20-request
   * per-pass budget and shares the same host request accounting.
   */
  chapterPages: 20,
  /**
   * Raw chapter rows one v2 feed job may map across pages, before release
   * dedupe. An explicit cap is not an error and never permanently disables the
   * provider; the feed reports `complete: false` with a continuation.
   */
  chapterRows: 2e3,
  /** Longest opaque chapter continuation token. */
  continuationLength: 512,
  /** Longest input string a bounded v2 transform will inspect. */
  transformInputLength: 16 * 1024,
  /** Longest string a bounded v2 transform may produce. */
  transformOutputLength: 8 * 1024,
  /** Longest separator literal an indexed `split` transform may declare. */
  transformSeparatorLength: 32,
  /** Longest literal search pattern a `replace` transform may declare. */
  transformPatternLength: 64,
  /** Longest literal replacement text a `replace` transform may declare. */
  transformReplacementLength: 1024,
  /** Most indexed parts (`split` / `path-segment` index bound, 0-based). */
  transformParts: 64,
  /**
   * Cooperative budget for the synchronous part of one operation (JSON parse,
   * selection, mapping). It is checked between steps; the network wait is
   * bounded separately by `request.timeoutMs`.
   */
  timeBudgetMs: 1500
};
var RECIPE_MAX_TIMEOUT_MS = 3e4;
var RECIPE_MAP_FIELDS = {
  search: { required: ["mangaId", "title"], optional: ["coverUrl"] },
  browseLatest: { required: ["mangaId", "title"], optional: ["coverUrl"] },
  browsePopular: { required: ["mangaId", "title"], optional: ["coverUrl"] },
  detail: {
    required: ["mangaId", "title"],
    optional: ["description", "coverUrl", "contentRating", "tags"]
  },
  chapters: {
    required: ["chapterId", "title", "index"],
    optional: ["publishedAt", "language", "releaseId"]
  },
  pages: { required: ["imageUrl"], optional: [] }
};

// ../mangaverse/packages/extensions-sdk/src/recipe/domain.ts
import { parse as parseHost } from "tldts";
function isAsciiLabel(label) {
  if (label.length === 0 || label.length > 63) return false;
  const first = label.charCodeAt(0);
  const last = label.charCodeAt(label.length - 1);
  const isAlnum = (code) => code >= 97 && code <= 122 || code >= 48 && code <= 57;
  if (!isAlnum(first) || !isAlnum(last)) return false;
  for (let index = 0; index < label.length; index += 1) {
    const code = label.charCodeAt(index);
    if (isAlnum(code) || code === 45) continue;
    return false;
  }
  return true;
}
function isPublicHostname(raw) {
  if (raw.length === 0 || raw.length > 253) return false;
  if (raw.endsWith(".")) return false;
  const labels = raw.split(".");
  if (labels.length < 2) return false;
  for (const label of labels) {
    if (!isAsciiLabel(label)) return false;
  }
  const parsed = parseHost(raw, { allowPrivateDomains: true });
  if (parsed.isIp === true) return false;
  return parsed.domain !== null;
}
function normalizeRecipeDomain(raw) {
  if (typeof raw !== "string") return { ok: false, reason: "must be a string" };
  if (raw.trim() !== raw) return { ok: false, reason: "must not have surrounding whitespace" };
  const value = raw.toLowerCase();
  if (value.startsWith("*.")) {
    const base = value.slice(2);
    if (!isPublicHostname(base)) {
      return {
        ok: false,
        reason: "wildcard must sit at or below a registrable public domain"
      };
    }
    return { ok: true, value };
  }
  if (value.includes("*")) {
    return { ok: false, reason: "only a leading * wildcard is allowed" };
  }
  if (!isPublicHostname(value)) {
    return { ok: false, reason: "must be a public hostname (not an IP or a public suffix)" };
  }
  return { ok: true, value };
}
function isDeclaredRecipeHost(domains, host) {
  return providerDomainsAllowHost(domains, host);
}

// ../mangaverse/packages/extensions-sdk/src/recipe/errors.ts
var RECIPE_ERROR_CODES = {
  invalid: "extensions.recipe.invalid",
  unsupportedVersion: "extensions.recipe.unsupported_version",
  documentTooLarge: "extensions.recipe.document_too_large",
  domainUndeclared: "extensions.recipe.domain.undeclared",
  paramsMissing: "extensions.recipe.params.missing",
  paramsInvalid: "extensions.recipe.params.invalid",
  requestInvalid: "extensions.recipe.request.invalid",
  parseInvalid: "extensions.recipe.parse.invalid",
  parseMissing: "extensions.recipe.parse.missing",
  parseAmbiguous: "extensions.recipe.parse.ambiguous",
  itemLimit: "extensions.recipe.limit.items",
  responseLimit: "extensions.recipe.limit.response",
  stringLimit: "extensions.recipe.limit.string",
  selectorLimit: "extensions.recipe.limit.selector",
  timeLimit: "extensions.recipe.limit.time",
  operationUnsupported: "extensions.recipe.operation.unsupported",
  grantDenied: "extensions.recipe.grant.denied",
  languageUnsupported: "extensions.recipe.language.unsupported",
  continuationInvalid: "extensions.recipe.continuation.invalid",
  continuationLimit: "extensions.recipe.continuation.limit",
  budgetLimit: "extensions.recipe.limit.budget",
  transportFailed: "extensions.recipe.transport.failed",
  rpcVersionMismatch: "extensions.recipe.rpc.version_mismatch",
  rpcProtocol: "extensions.recipe.rpc.protocol",
  rpcMessageTooLarge: "extensions.recipe.rpc.message_too_large",
  rpcPayloadInvalid: "extensions.recipe.rpc.payload_invalid",
  rpcDigestMismatch: "extensions.recipe.rpc.digest_mismatch",
  rpcRequestDenied: "extensions.recipe.rpc.request_denied",
  rpcRequestLimit: "extensions.recipe.rpc.request_limit",
  rpcLoadFailed: "extensions.recipe.rpc.load_failed",
  rpcCancelled: "extensions.recipe.rpc.cancelled",
  rpcTimeout: "extensions.recipe.rpc.timeout",
  rpcStale: "extensions.recipe.rpc.stale",
  rpcWorkerUnavailable: "extensions.recipe.rpc.worker_unavailable",
  rpcWorkerCrashed: "extensions.recipe.rpc.worker_crashed"
};
function recipeError(code, message, details) {
  return createAppError({
    code,
    message,
    ...details !== void 0 ? { details } : {}
  });
}

// ../mangaverse/packages/extensions-sdk/src/recipe/path.ts
function isKeyStart(code) {
  return code >= 65 && code <= 90 || code >= 97 && code <= 122 || code === 95 || code === 36;
}
function isKeyPart(code) {
  return isKeyStart(code) || code >= 48 && code <= 57 || code === 45;
}
function isDigit2(code) {
  return code >= 48 && code <= 57;
}
function parseJsonPath(expression, root) {
  if (expression.length === 0) return { ok: false, reason: "syntax", at: 0 };
  if (expression.length > RECIPE_LIMITS.templateLength) {
    return { ok: false, reason: "too_long", at: 0 };
  }
  let index = 0;
  if (root) {
    if (!expression.startsWith("json")) return { ok: false, reason: "root", at: 0 };
    index = 4;
  }
  const steps = [];
  if (!root && isKeyStart(expression.charCodeAt(0))) {
    const start = index;
    index += 1;
    while (index < expression.length && isKeyPart(expression.charCodeAt(index))) {
      index += 1;
    }
    steps.push({ kind: "key", key: expression.slice(start, index) });
  }
  while (index < expression.length) {
    const code = expression.charCodeAt(index);
    if (code === 46) {
      index += 1;
      const start = index;
      if (index >= expression.length || !isKeyStart(expression.charCodeAt(index))) {
        return { ok: false, reason: "syntax", at: start };
      }
      index += 1;
      while (index < expression.length && isKeyPart(expression.charCodeAt(index))) {
        index += 1;
      }
      steps.push({ kind: "key", key: expression.slice(start, index) });
    } else if (code === 91) {
      index += 1;
      if (index >= expression.length) return { ok: false, reason: "syntax", at: index };
      if (expression.charCodeAt(index) === 93) {
        steps.push({ kind: "flatten" });
        index += 1;
      } else if (expression.charCodeAt(index) === 34) {
        index += 1;
        const start = index;
        while (index < expression.length && expression.charCodeAt(index) !== 34) {
          index += 1;
        }
        if (index >= expression.length || index === start) {
          return { ok: false, reason: "syntax", at: start };
        }
        steps.push({ kind: "key", key: expression.slice(start, index) });
        index += 1;
        if (index >= expression.length || expression.charCodeAt(index) !== 93) {
          return { ok: false, reason: "syntax", at: index };
        }
        index += 1;
      } else if (isDigit2(expression.charCodeAt(index))) {
        const start = index;
        while (index < expression.length && isDigit2(expression.charCodeAt(index))) {
          index += 1;
        }
        if (index >= expression.length || expression.charCodeAt(index) !== 93) {
          return { ok: false, reason: "syntax", at: index };
        }
        const parsed = Number(expression.slice(start, index));
        steps.push({ kind: "index", index: parsed });
        index += 1;
      } else {
        return { ok: false, reason: "syntax", at: index };
      }
    } else {
      return { ok: false, reason: "syntax", at: index };
    }
    if (steps.length > RECIPE_LIMITS.pathSteps) {
      return { ok: false, reason: "too_long", at: index };
    }
  }
  return { ok: true, steps };
}
function isJsonRootPath(expression) {
  return parseJsonPath(expression, true).ok;
}
function isJsonItemPath(expression) {
  return parseJsonPath(expression, false).ok;
}

// ../mangaverse/packages/extensions-sdk/src/recipe/selectors.ts
function isIdentStart(code) {
  return code >= 65 && code <= 90 || code >= 97 && code <= 122 || code === 95 || code === 45;
}
function isIdentPart(code) {
  return isIdentStart(code) || code >= 48 && code <= 57;
}
function isWhitespace2(code) {
  return code === 32 || code === 9 || code === 10 || code === 13;
}
function skipWhitespace2(selector, start) {
  let index = start;
  while (index < selector.length && isWhitespace2(selector.charCodeAt(index))) index += 1;
  return index;
}
function readIdent(selector, start) {
  if (start >= selector.length || !isIdentStart(selector.charCodeAt(start))) {
    return { ok: false, at: start };
  }
  let index = start + 1;
  while (index < selector.length && isIdentPart(selector.charCodeAt(index))) index += 1;
  return { ok: true, value: selector.slice(start, index).toLowerCase(), next: index };
}
function readAttributeValue(selector, start) {
  if (start >= selector.length) return { ok: false, at: start };
  const quote = selector.charCodeAt(start);
  if (quote === 34 || quote === 39) {
    let index2 = start + 1;
    while (index2 < selector.length && selector.charCodeAt(index2) !== quote) index2 += 1;
    if (index2 >= selector.length) return { ok: false, at: start };
    return { ok: true, value: selector.slice(start + 1, index2), next: index2 + 1 };
  }
  let index = start;
  while (index < selector.length && !isWhitespace2(selector.charCodeAt(index)) && selector.charCodeAt(index) !== 93) {
    index += 1;
  }
  if (index === start) return { ok: false, at: start };
  return { ok: true, value: selector.slice(start, index), next: index };
}
function parseNthFormula(raw) {
  let formula = "";
  for (let index = 0; index < raw.length; index += 1) {
    const code = raw.charCodeAt(index);
    if (!isWhitespace2(code)) formula += raw.charAt(index).toLowerCase();
  }
  if (formula.length === 0) return void 0;
  if (formula === "odd") return { kind: "odd" };
  if (formula === "even") return { kind: "even" };
  let allDigits = true;
  for (let index = 0; index < formula.length; index += 1) {
    const code = formula.charCodeAt(index);
    if (code < 48 || code > 57) {
      allDigits = false;
      break;
    }
  }
  if (allDigits) {
    if (formula.length > 9) return void 0;
    const index = Number(formula);
    if (!Number.isSafeInteger(index) || index < 1) return void 0;
    return { kind: "index", index };
  }
  const nIndex = formula.indexOf("n");
  if (nIndex < 0 || formula.indexOf("n", nIndex + 1) >= 0) return void 0;
  const aText = formula.slice(0, nIndex);
  const bText = formula.slice(nIndex + 1);
  let a;
  if (aText === "" || aText === "+") a = 1;
  else if (aText === "-") a = -1;
  else {
    if (aText.length > 5) return void 0;
    const digits = aText.startsWith("+") || aText.startsWith("-") ? aText.slice(1) : aText;
    if (digits.length === 0) return void 0;
    for (let index = 0; index < digits.length; index += 1) {
      const code = digits.charCodeAt(index);
      if (code < 48 || code > 57) return void 0;
    }
    a = Number(aText);
    if (!Number.isSafeInteger(a) || a === 0) return void 0;
  }
  let b = 0;
  if (bText.length > 0) {
    if (bText.charCodeAt(0) !== 43 && bText.charCodeAt(0) !== 45) return void 0;
    if (bText.length > 6) return void 0;
    for (let index = 1; index < bText.length; index += 1) {
      const code = bText.charCodeAt(index);
      if (code < 48 || code > 57) return void 0;
    }
    b = Number(bText);
    if (!Number.isSafeInteger(b)) return void 0;
  }
  return { kind: "anb", a, b };
}
function parseRestrictedCompound(selector, start, state) {
  const parsed = parseCompound(selector, start, state, false);
  if (!parsed.ok) return parsed;
  if (parsed.compound.tag === null && parsed.compound.id === null && parsed.compound.classes.length === 0 && parsed.compound.attributes.length === 0) {
    return { ok: false, reason: "empty pseudo-class argument", at: start };
  }
  return parsed;
}
function readContainsArgument(selector, start) {
  if (start >= selector.length) {
    return { ok: false, reason: "unterminated :contains argument", at: start };
  }
  const quote = selector.charCodeAt(start);
  if (quote === 34 || quote === 39) {
    let text2 = "";
    let index2 = start + 1;
    while (index2 < selector.length) {
      const code = selector.charCodeAt(index2);
      if (code === quote) {
        index2 += 1;
        const after = skipWhitespace2(selector, index2);
        if (after >= selector.length || selector.charCodeAt(after) !== 41) {
          return { ok: false, reason: "unterminated :contains argument", at: index2 };
        }
        if (text2.length === 0) {
          return { ok: false, reason: "empty :contains argument", at: start };
        }
        return { ok: true, text: text2, next: after + 1 };
      }
      if (code === 92) {
        index2 += 1;
        if (index2 >= selector.length) {
          return { ok: false, reason: "unterminated :contains escape", at: index2 };
        }
        text2 += selector.charAt(index2);
        index2 += 1;
        continue;
      }
      text2 += selector.charAt(index2);
      index2 += 1;
    }
    return { ok: false, reason: "unterminated :contains argument", at: start };
  }
  let index = start;
  while (index < selector.length && selector.charCodeAt(index) !== 41) index += 1;
  if (index >= selector.length) {
    return { ok: false, reason: "unterminated :contains argument", at: start };
  }
  const text = selector.slice(start, index).trim();
  if (text.length === 0) {
    return { ok: false, reason: "empty :contains argument", at: start };
  }
  return { ok: true, text, next: index + 1 };
}
function parsePseudo(selector, start, state) {
  if (!state.extended) {
    return { ok: false, reason: "unsupported selector syntax", at: start };
  }
  const ident = readIdent(selector, start + 1);
  if (!ident.ok) return { ok: false, reason: "invalid pseudo-class", at: ident.at };
  let index = ident.next;
  if (index >= selector.length || selector.charCodeAt(index) !== 40) {
    return { ok: false, reason: "pseudo-class requires parentheses", at: index };
  }
  index += 1;
  index = skipWhitespace2(selector, index);
  let pseudo;
  if (ident.value === "not") {
    const inner = parseRestrictedCompound(selector, index, state);
    if (!inner.ok) return inner;
    index = skipWhitespace2(selector, inner.next);
    if (index >= selector.length || selector.charCodeAt(index) !== 41) {
      return { ok: false, reason: "unterminated :not argument", at: index };
    }
    index += 1;
    pseudo = { kind: "not", compound: inner.compound };
  } else if (ident.value === "has") {
    const inner = parseRestrictedCompound(selector, index, state);
    if (!inner.ok) return inner;
    index = skipWhitespace2(selector, inner.next);
    if (index >= selector.length || selector.charCodeAt(index) !== 41) {
      return { ok: false, reason: "unterminated :has argument", at: index };
    }
    index += 1;
    pseudo = { kind: "has", compound: inner.compound };
  } else if (ident.value === "nth-child") {
    const close = selector.indexOf(")", index);
    if (close < 0) {
      return { ok: false, reason: "unterminated :nth-child argument", at: index };
    }
    const formula = parseNthFormula(selector.slice(index, close));
    if (formula === void 0) {
      return { ok: false, reason: "unsupported :nth-child formula", at: index };
    }
    index = close + 1;
    pseudo = { kind: "nth-child", formula };
  } else if (ident.value === "contains") {
    const argument = readContainsArgument(selector, index);
    if (!argument.ok) return argument;
    index = argument.next;
    pseudo = { kind: "contains", text: argument.text };
  } else {
    return { ok: false, reason: "unsupported pseudo-class", at: start };
  }
  state.pseudos += 1;
  if (state.pseudos > RECIPE_LIMITS.selectorPseudos) {
    return { ok: false, reason: "selector has too many pseudo-classes", at: start };
  }
  return { ok: true, pseudo, next: index };
}
function parseCompound(selector, start, state, allowPseudos) {
  let index = start;
  let tag = null;
  const classes = [];
  let id = null;
  const attributes = [];
  const pseudos = [];
  let compoundPseudos = 0;
  const code = selector.charCodeAt(index);
  if (code === 42) {
    tag = "*";
    index += 1;
  } else if (isIdentStart(code)) {
    const ident = readIdent(selector, index);
    if (!ident.ok) return { ok: false, reason: "invalid tag name", at: ident.at };
    tag = ident.value;
    index = ident.next;
  }
  while (index < selector.length) {
    const marker = selector.charCodeAt(index);
    if (marker === 46 || marker === 35) {
      const ident = readIdent(selector, index + 1);
      if (!ident.ok) return { ok: false, reason: "invalid class or id", at: ident.at };
      if (marker === 46) classes.push(ident.value);
      else id = ident.value;
      index = ident.next;
      continue;
    }
    if (marker === 91) {
      index += 1;
      index = skipWhitespace2(selector, index);
      const name = readIdent(selector, index);
      if (!name.ok) return { ok: false, reason: "invalid attribute name", at: name.at };
      index = skipWhitespace2(selector, name.next);
      if (index >= selector.length) {
        return { ok: false, reason: "unterminated attribute selector", at: index };
      }
      if (selector.charCodeAt(index) === 93) {
        attributes.push({ name: name.value, operator: "exists" });
        index += 1;
        continue;
      }
      let operator;
      const opCode = selector.charCodeAt(index);
      if (opCode === 61) {
        operator = "equals";
        index += 1;
      } else if ((opCode === 42 || opCode === 94 || opCode === 36) && selector.charCodeAt(index + 1) === 61) {
        operator = opCode === 42 ? "contains" : opCode === 94 ? "startsWith" : "endsWith";
        index += 2;
      } else {
        return { ok: false, reason: "unsupported attribute operator", at: index };
      }
      index = skipWhitespace2(selector, index);
      const value = readAttributeValue(selector, index);
      if (!value.ok) return { ok: false, reason: "invalid attribute value", at: value.at };
      index = skipWhitespace2(selector, value.next);
      if (index >= selector.length || selector.charCodeAt(index) !== 93) {
        return { ok: false, reason: "unterminated attribute selector", at: index };
      }
      attributes.push({ name: name.value, operator, value: value.value });
      index += 1;
      continue;
    }
    if (marker === 58) {
      if (!allowPseudos || !state.extended) {
        return { ok: false, reason: "unsupported selector syntax", at: index };
      }
      const pseudo = parsePseudo(selector, index, state);
      if (!pseudo.ok) return pseudo;
      compoundPseudos += 1;
      if (compoundPseudos > RECIPE_LIMITS.selectorPseudosPerCompound) {
        return { ok: false, reason: "compound has too many pseudo-classes", at: index };
      }
      pseudos.push(pseudo.pseudo);
      index = pseudo.next;
      continue;
    }
    break;
  }
  if (tag === null && id === null && classes.length === 0 && attributes.length === 0) {
    return { ok: false, reason: "empty compound selector", at: start };
  }
  return {
    ok: true,
    compound: { tag, id, classes, attributes, pseudos },
    next: index
  };
}
function parseSelector(selector, options = {}) {
  if (selector.length === 0) return { ok: false, reason: "empty selector", at: 0 };
  if (selector.length > RECIPE_LIMITS.selectorLength) {
    return { ok: false, reason: "selector too long", at: 0 };
  }
  const state = { extended: options.extended === true, pseudos: 0 };
  const groups = [];
  let compounds = [];
  let combinators = [];
  let index = 0;
  let steps = 0;
  while (index < selector.length) {
    index = skipWhitespace2(selector, index);
    if (index >= selector.length) break;
    if (selector.charCodeAt(index) === 44) {
      return { ok: false, reason: "empty selector group", at: index };
    }
    const compound = parseCompound(selector, index, state, true);
    if (!compound.ok) return compound;
    compounds.push(compound.compound);
    steps += 1;
    if (steps > RECIPE_LIMITS.selectorSteps) {
      return { ok: false, reason: "selector has too many steps", at: index };
    }
    index = compound.next;
    const beforeWhitespace = index;
    index = skipWhitespace2(selector, index);
    const hadWhitespace = index > beforeWhitespace;
    if (index >= selector.length) break;
    const code = selector.charCodeAt(index);
    if (code === 44) {
      groups.push({ compounds, combinators });
      compounds = [];
      combinators = [];
      index += 1;
      continue;
    }
    if (code === 62) {
      combinators.push("child");
      index = skipWhitespace2(selector, index + 1);
      if (index >= selector.length) return { ok: false, reason: "dangling combinator", at: index };
      continue;
    }
    if (state.extended && code === 43) {
      combinators.push("adjacent");
      index = skipWhitespace2(selector, index + 1);
      if (index >= selector.length) return { ok: false, reason: "dangling combinator", at: index };
      continue;
    }
    if (state.extended && code === 126) {
      combinators.push("sibling");
      index = skipWhitespace2(selector, index + 1);
      if (index >= selector.length) return { ok: false, reason: "dangling combinator", at: index };
      continue;
    }
    if (hadWhitespace) {
      combinators.push("descendant");
      continue;
    }
    return { ok: false, reason: "unsupported selector syntax", at: index };
  }
  if (compounds.length === 0) return { ok: false, reason: "empty selector", at: index };
  groups.push({ compounds, combinators });
  return { ok: true, groups };
}

// ../mangaverse/packages/extensions-sdk/src/recipe/template.ts
function isParamStart(code) {
  return code >= 65 && code <= 90 || code >= 97 && code <= 122 || code === 95;
}
function isParamPart(code) {
  return isParamStart(code) || code >= 48 && code <= 57;
}
function parseTemplate(template) {
  const names = [];
  const seen = /* @__PURE__ */ new Set();
  let index = 0;
  while (index < template.length) {
    const open = template.indexOf("{", index);
    if (open < 0) {
      const stray2 = template.indexOf("}", index);
      if (stray2 >= 0) return { ok: false, reason: "stray }", at: stray2 };
      break;
    }
    const stray = template.indexOf("}", index);
    if (stray >= 0 && stray < open) return { ok: false, reason: "stray }", at: stray };
    const close = template.indexOf("}", open + 1);
    if (close < 0) return { ok: false, reason: "unterminated {", at: open };
    const name = template.slice(open + 1, close);
    if (name.length === 0) return { ok: false, reason: "empty placeholder", at: open };
    if (!isParamStart(name.charCodeAt(0))) {
      return { ok: false, reason: "placeholder must start with a letter or _", at: open + 1 };
    }
    for (let offset = 1; offset < name.length; offset += 1) {
      if (!isParamPart(name.charCodeAt(offset))) {
        return { ok: false, reason: "placeholder has an invalid character", at: open + 1 + offset };
      }
    }
    if (name.includes("{")) return { ok: false, reason: "nested {", at: open };
    if (!seen.has(name)) {
      seen.add(name);
      names.push(name);
    }
    index = close + 1;
  }
  return { ok: true, names };
}

// ../mangaverse/packages/extensions-sdk/src/recipe/step-ref.ts
var STEP_REF = /^\$\{step([0-9]{1,3})\.body\.([^{}]+)\}$/;
function parseRecipeStepRef(value) {
  const match = STEP_REF.exec(value);
  if (match === null) {
    return {
      ok: false,
      reason: "must be one ${stepN.body.<field-path>} reference (no expressions or other outputs)"
    };
  }
  const rawIndex = match[1] ?? "";
  if (rawIndex.length > 1 && rawIndex.startsWith("0")) {
    return { ok: false, reason: "step index must not have leading zeros" };
  }
  const stepIndex = Number(rawIndex);
  if (!Number.isSafeInteger(stepIndex) || stepIndex < 0) {
    return { ok: false, reason: "step index is invalid" };
  }
  const path = match[2] ?? "";
  if (path.length === 0 || !parseJsonPath(path, false).ok) {
    return {
      ok: false,
      reason: "must select one bounded stage output field path (for example data.id)"
    };
  }
  return { ok: true, stepIndex, path };
}

// ../mangaverse/packages/extensions-sdk/src/recipe/schema.ts
var httpsUrlSchema = z6.url({
  protocol: /^https$/,
  error: "must be an https URL"
});
var rootPathSchema = z6.string({ error: "must be a JSON path" }).min(1).max(512).refine(isJsonRootPath, {
  error: "must be a JSON path starting with json (for example json.data[])"
});
var itemPathSchema = z6.string({ error: "must be a JSON path" }).min(1).max(512).refine(isJsonItemPath, {
  error: "must be a JSON path relative to the item (for example title or data[0].id)"
});
var selectorSchemaV1 = z6.string({ error: "must be a CSS selector" }).min(1).max(RECIPE_LIMITS.selectorLength).refine((value) => parseSelector(value).ok, {
  error: "must be a supported CSS selector (tag, .class, #id, [attr], >, space, comma)"
});
var selectorSchemaV2 = z6.string({ error: "must be a CSS selector" }).min(1).max(RECIPE_LIMITS.selectorLength).refine((value) => parseSelector(value, { extended: true }).ok, {
  error: "must be a supported v2 CSS selector (tag, .class, #id, [attr], >, space, comma, +, ~, :not, :nth-child, :contains, :has)"
});
var templateSchema = z6.string({ error: "must be a template string" }).min(1).max(RECIPE_LIMITS.templateLength).refine((value) => parseTemplate(value).ok, { error: "must contain well-formed {placeholders}" });
var transformSchemaV1 = z6.enum(RECIPE_TRANSFORMS_V1, {
  error: `must be one of: ${RECIPE_TRANSFORMS_V1.join(", ")}`
});
var transformNameV2Schema = z6.enum(RECIPE_TRANSFORM_STRING_NAMES_V2, {
  error: `must be one of: ${RECIPE_TRANSFORM_STRING_NAMES_V2.join(", ")} or a bounded descriptor`
});
var transformDescriptorV2Schema = z6.union([
  z6.strictObject({
    name: z6.literal("path-segment"),
    index: z6.number().int().min(0).max(RECIPE_LIMITS.transformParts - 1).optional()
  }),
  z6.strictObject({
    name: z6.literal("split"),
    separator: z6.string().min(1).max(RECIPE_LIMITS.transformSeparatorLength),
    index: z6.number().int().min(0).max(RECIPE_LIMITS.transformParts - 1)
  }),
  z6.strictObject({
    name: z6.literal("replace"),
    pattern: z6.string().min(1).max(RECIPE_LIMITS.transformPatternLength),
    replacement: z6.string().max(RECIPE_LIMITS.transformReplacementLength)
  })
]);
var transformSchemaV2 = z6.union([transformNameV2Schema, transformDescriptorV2Schema]);
var paramNameSchema = z6.string().min(1).max(64).refine(
  (name) => {
    const parsed = parseTemplate(`{${name}}`);
    return parsed.ok && parsed.names.length === 1 && parsed.names[0] === name;
  },
  { error: "must be a placeholder name (letters, digits and _, starting with a letter or _)" }
);
var contextNameSchema = z6.string().min(1).max(32).refine(
  (name) => {
    const parsed = parseTemplate(`{${name}}`);
    return parsed.ok && parsed.names.length === 1 && parsed.names[0] === name;
  },
  { error: "must be a placeholder name (letters, digits and _, starting with a letter or _)" }
);
function isAllDigits(value) {
  if (value.length === 0) return false;
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code < 48 || code > 57) return false;
  }
  return true;
}
function isSemver(value) {
  const parts = value.split(".");
  return parts.length === 3 && parts.every(isAllDigits);
}
function isSlug(value) {
  if (value.length === 0 || value.length > 64) return false;
  let previousHyphen = true;
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    const isLower = code >= 97 && code <= 122;
    const isDigit3 = code >= 48 && code <= 57;
    if (isLower || isDigit3) {
      previousHyphen = false;
      continue;
    }
    if (code === 45 && !previousHyphen) {
      previousHyphen = true;
      continue;
    }
    return false;
  }
  return !previousHyphen;
}
var paramSpecSchema = z6.strictObject({
  type: z6.enum(RECIPE_PARAM_TYPES, { error: "must be string, integer or boolean" }),
  required: z6.boolean().optional(),
  default: z6.union([z6.string(), z6.number(), z6.boolean()]).optional(),
  min: z6.number().optional(),
  max: z6.number().optional(),
  minLength: z6.number().int().nonnegative().optional(),
  maxLength: z6.number().int().nonnegative().optional(),
  enum: z6.array(z6.union([z6.string(), z6.number(), z6.boolean()])).min(1).max(50).optional()
}).superRefine((spec, ctx) => {
  if (spec.type === "string") {
    if (spec.min !== void 0 || spec.max !== void 0) {
      ctx.addIssue({ code: "custom", message: "min/max apply to integer params only" });
    }
    if (spec.minLength !== void 0 && spec.maxLength !== void 0) {
      if (spec.minLength > spec.maxLength) {
        ctx.addIssue({ code: "custom", message: "minLength must not exceed maxLength" });
      }
    }
    if (spec.default !== void 0 && typeof spec.default !== "string") {
      ctx.addIssue({ code: "custom", message: "default must be a string", path: ["default"] });
    }
    if (spec.enum !== void 0 && spec.enum.some((entry) => typeof entry !== "string")) {
      ctx.addIssue({ code: "custom", message: "enum entries must be strings", path: ["enum"] });
    }
    return;
  }
  if (spec.type === "integer") {
    if (spec.minLength !== void 0 || spec.maxLength !== void 0) {
      ctx.addIssue({
        code: "custom",
        message: "minLength/maxLength apply to string params only"
      });
    }
    if (spec.min !== void 0 && spec.max !== void 0 && spec.min > spec.max) {
      ctx.addIssue({ code: "custom", message: "min must not exceed max" });
    }
    if (spec.default !== void 0) {
      if (typeof spec.default !== "number" || !Number.isInteger(spec.default)) {
        ctx.addIssue({
          code: "custom",
          message: "default must be an integer",
          path: ["default"]
        });
      }
    }
    if (spec.enum !== void 0 && spec.enum.some((entry) => !Number.isInteger(entry))) {
      ctx.addIssue({ code: "custom", message: "enum entries must be integers", path: ["enum"] });
    }
    return;
  }
  if (spec.min !== void 0 || spec.max !== void 0) {
    ctx.addIssue({ code: "custom", message: "min/max apply to integer params only" });
  }
  if (spec.minLength !== void 0 || spec.maxLength !== void 0) {
    ctx.addIssue({ code: "custom", message: "minLength/maxLength apply to string params only" });
  }
  if (spec.default !== void 0 && typeof spec.default !== "boolean") {
    ctx.addIssue({ code: "custom", message: "default must be a boolean", path: ["default"] });
  }
  if (spec.enum !== void 0 && spec.enum.some((entry) => typeof entry !== "boolean")) {
    ctx.addIssue({ code: "custom", message: "enum entries must be booleans", path: ["enum"] });
  }
});
var paramSpecSchemaV2 = z6.strictObject({
  type: z6.enum(RECIPE_PARAM_TYPES, { error: "must be string, integer or boolean" }),
  required: z6.boolean().optional(),
  default: z6.union([z6.string(), z6.number(), z6.boolean()]).optional(),
  min: z6.number().optional(),
  max: z6.number().optional(),
  minLength: z6.number().int().nonnegative().optional(),
  maxLength: z6.number().int().nonnegative().optional(),
  enum: z6.array(z6.union([z6.string(), z6.number(), z6.boolean()])).min(1).max(50).optional(),
  /** A bounded prior-step parameter ref (`${step0.body.data.id}`), v2 multi-step only. */
  from: z6.string().min(1).max(RECIPE_LIMITS.templateLength).optional()
}).superRefine((spec, ctx) => {
  const { from: _ignoredFrom, ...baseSpec } = spec;
  const base = paramSpecSchema.safeParse(baseSpec);
  if (!base.success) {
    for (const issue of base.error.issues) {
      ctx.addIssue({
        code: "custom",
        message: issue.message,
        path: issue.path
      });
    }
  }
  if (spec.from === void 0) return;
  const ref = parseRecipeStepRef(spec.from);
  if (!ref.ok) {
    ctx.addIssue({ code: "custom", message: ref.reason, path: ["from"] });
  }
  if (spec.default !== void 0) {
    ctx.addIssue({
      code: "custom",
      message: "a referenced param cannot also declare a default",
      path: ["default"]
    });
  }
});
var paramsSchemaV2 = z6.record(z6.string(), paramSpecSchemaV2).superRefine((params, ctx) => {
  for (const name of Object.keys(params)) {
    const parsed = parseTemplate(`{${name}}`);
    if (!parsed.ok || parsed.names[0] !== name) {
      ctx.addIssue({
        code: "custom",
        message: "param names must be letters, digits and _, starting with a letter or _",
        path: [name]
      });
    }
  }
});
var paramsSchema = z6.record(z6.string(), paramSpecSchema).superRefine((params, ctx) => {
  for (const name of Object.keys(params)) {
    const parsed = parseTemplate(`{${name}}`);
    if (!parsed.ok || parsed.names[0] !== name) {
      ctx.addIssue({
        code: "custom",
        message: "param names must be letters, digits and _, starting with a letter or _",
        path: [name]
      });
    }
  }
});
var headersSchema = z6.record(z6.string(), z6.string().max(RECIPE_LIMITS.headerLength)).superRefine((headers, ctx) => {
  const allowed = RECIPE_ALLOWED_HEADERS;
  for (const [name, value] of Object.entries(headers)) {
    if (!allowed.includes(name.toLowerCase())) {
      ctx.addIssue({
        code: "custom",
        message: `header is not allowed; use one of: ${RECIPE_ALLOWED_HEADERS.join(", ")}`,
        path: [name]
      });
    }
    let hasControl = false;
    for (let index = 0; index < value.length; index += 1) {
      const code = value.charCodeAt(index);
      if (code < 32 || code === 127) hasControl = true;
    }
    if (hasControl) {
      ctx.addIssue({
        code: "custom",
        message: "header value must not contain control characters",
        path: [name]
      });
    }
  }
});
var requestUrlField = z6.string().min(1).max(RECIPE_LIMITS.urlLength).refine((value) => value.startsWith("https://"), {
  error: "must start with https:// (the scheme cannot be templated)"
});
var requestShape = {
  url: requestUrlField,
  params: paramsSchema.default({}),
  headers: headersSchema.optional(),
  timeoutMs: z6.number().int().min(1e3).max(RECIPE_MAX_TIMEOUT_MS).optional()
};
var requestShapeV2 = {
  ...requestShape,
  params: paramsSchemaV2.default({})
};
function refineRequest(request, ctx) {
  const parsed = parseTemplate(request.url);
  if (!parsed.ok) {
    ctx.addIssue({ code: "custom", message: parsed.reason, path: ["url"] });
    return;
  }
  const declared = Object.keys(request.params);
  for (const name of parsed.names) {
    if (!declared.includes(name)) {
      ctx.addIssue({
        code: "custom",
        message: `placeholder {${name}} is not a declared param`,
        path: ["url"]
      });
    }
  }
}
var requestSchema = z6.strictObject({
  method: z6.literal("GET", { error: "only GET is supported" }).default("GET"),
  ...requestShape
}).superRefine(refineRequest);
var bodyFieldNameSchema = z6.string().min(1).max(64).refine((value) => /^[A-Za-z_][A-Za-z0-9_.-]*$/.test(value), {
  error: "must be a safe field name"
});
var bodyFieldValueSchema = z6.union([
  z6.string().max(RECIPE_LIMITS.bodyValueLength),
  z6.number().refine(Number.isFinite, { error: "must be a finite number" }),
  z6.boolean(),
  z6.strictObject({ param: paramNameSchema })
]);
var bodyFieldsSchema = z6.record(bodyFieldNameSchema, bodyFieldValueSchema).refine((fields) => Object.keys(fields).length <= RECIPE_LIMITS.requestBodyFields, {
  message: `body has more than ${RECIPE_LIMITS.requestBodyFields} fields`
});
var graphqlOperationNameSchema = z6.string().min(1).max(64).refine((value) => /^[A-Za-z_][A-Za-z0-9_]*$/.test(value), {
  error: "must be a GraphQL operation name"
});
var graphqlBodySchema = z6.strictObject({
  kind: z6.literal("graphql"),
  operationName: graphqlOperationNameSchema,
  document: z6.string().min(1).max(RECIPE_LIMITS.graphqlDocumentLength),
  variables: bodyFieldsSchema.optional()
}).superRefine((body, ctx) => {
  const problem = readOnlyGraphqlDocumentProblem(body.document, body.operationName);
  if (problem !== void 0) {
    ctx.addIssue({ code: "custom", message: problem, path: ["document"] });
    return;
  }
  const declaredVariables = new Set(Object.keys(body.variables ?? {}));
  for (const name of graphqlDocumentVariableNames(body.document)) {
    if (!declaredVariables.has(name)) {
      ctx.addIssue({
        code: "custom",
        message: `GraphQL variable $${name} is not declared in variables`,
        path: ["variables"]
      });
      return;
    }
  }
});
var bodyV2Schema = z6.discriminatedUnion("kind", [
  z6.strictObject({ kind: z6.literal("form"), fields: bodyFieldsSchema }),
  z6.strictObject({ kind: z6.literal("json"), fields: bodyFieldsSchema }),
  graphqlBodySchema
]);
var sessionSlotNameSchema = z6.string().min(1).max(32).refine((value) => /^[a-z0-9][a-z0-9-]*$/.test(value), {
  error: "must be a lowercase slot name"
});
var requestStateSchema = z6.strictObject({
  cookies: z6.literal("isolated").optional(),
  token: z6.strictObject({
    slot: sessionSlotNameSchema,
    header: z6.enum(["authorization", "cookie"]),
    scheme: z6.enum(["bearer"]).optional()
  }).refine((token) => token.scheme === void 0 || token.header === "authorization", {
    message: "scheme applies to the authorization header only",
    path: ["scheme"]
  }).optional()
}).refine((state) => state.cookies !== void 0 || state.token !== void 0, {
  message: "state must declare cookies or a token slot"
});
function checkBodyValueParams(fields, params, ctx, path) {
  for (const [name, value] of Object.entries(fields)) {
    if (typeof value === "object" && value !== null && "param" in value) {
      const param = value.param;
      if (typeof param !== "string" || !Object.prototype.hasOwnProperty.call(params, param)) {
        ctx.addIssue({
          code: "custom",
          message: `body field "${name}" references an undeclared param`,
          path: [...path, name]
        });
      }
    }
  }
}
function refineRequestV2(request, ctx) {
  refineRequest(request, ctx);
  const authority = /^https:\/\/([^/?#]+)/.exec(request.url)?.[1];
  if (authority === void 0 || authority.includes("{")) {
    ctx.addIssue({
      code: "custom",
      message: "the request host must be a static https origin",
      path: ["url"]
    });
  } else if (authority.includes(":")) {
    ctx.addIssue({
      code: "custom",
      message: "the request host must not carry a port",
      path: ["url"]
    });
  }
  if (request.url.includes("#")) {
    ctx.addIssue({
      code: "custom",
      message: "a request URL may not carry a fragment",
      path: ["url"]
    });
  }
  const query = request.url.includes("?") ? request.url.slice(request.url.indexOf("?") + 1) : "";
  for (const part of query.split("&")) {
    const name = part.split("=")[0] ?? "";
    if (name.includes("{")) {
      ctx.addIssue({
        code: "custom",
        message: "a query parameter name may not be templated",
        path: ["url"]
      });
    }
  }
  const body = request.body;
  if (request.method === "POST") {
    if (body === void 0) {
      ctx.addIssue({
        code: "custom",
        message: "a POST request must declare its body",
        path: ["body"]
      });
    }
  } else if (body !== void 0) {
    ctx.addIssue({
      code: "custom",
      message: "only POST requests may declare a body",
      path: ["body"]
    });
  }
  if (body !== void 0) {
    if (body.kind === "graphql") {
      checkBodyValueParams(
        body.variables ?? {},
        request.params,
        ctx,
        ["body", "variables"]
      );
    } else {
      checkBodyValueParams(body.fields, request.params, ctx, [
        "body",
        "fields"
      ]);
    }
  }
}
var requestV2Schema = z6.strictObject({
  method: z6.enum(RECIPE_REQUEST_METHODS, { error: "must be GET, HEAD or POST" }),
  ...requestShapeV2,
  body: bodyV2Schema.optional(),
  contextHeaders: z6.array(z6.enum(RECIPE_CONTEXT_HEADERS)).max(RECIPE_CONTEXT_HEADERS.length).refine((headers) => new Set(headers).size === headers.length, {
    message: "contextHeaders must not repeat"
  }).optional(),
  state: requestStateSchema.optional()
}).superRefine(refineRequestV2);
var languageQueryParamSchema = z6.string().min(1).max(64).refine((name) => /^[A-Za-z0-9_.[\]]+$/.test(name), {
  error: "must be a query parameter name"
});
var languagePlanSchema = z6.discriminatedUnion("mode", [
  z6.strictObject({ mode: z6.literal("none") }),
  z6.strictObject({
    mode: z6.literal("one"),
    queryParam: languageQueryParamSchema
  }),
  z6.strictObject({
    mode: z6.literal("repeated"),
    queryParam: languageQueryParamSchema
  }),
  z6.strictObject({
    mode: z6.literal("full-feed"),
    localFilter: z6.literal("chapter-language").optional()
  })
]);
var stepV2Schema = z6.strictObject({
  method: z6.enum(RECIPE_REQUEST_METHODS, { error: "must be GET, HEAD or POST" }),
  ...requestShapeV2,
  body: bodyV2Schema.optional(),
  contextHeaders: z6.array(z6.enum(RECIPE_CONTEXT_HEADERS)).max(RECIPE_CONTEXT_HEADERS.length).refine((headers) => new Set(headers).size === headers.length, {
    message: "contextHeaders must not repeat"
  }).optional(),
  state: requestStateSchema.optional(),
  language: languagePlanSchema.optional()
}).superRefine(refineRequestV2);
var pagePaginationSchema = z6.strictObject({
  mode: z6.literal("page"),
  pageParam: paramNameSchema,
  limitParam: paramNameSchema.optional(),
  totalPath: rootPathSchema.optional()
});
var offsetPaginationSchema = z6.strictObject({
  mode: z6.literal("offset"),
  pageParam: paramNameSchema,
  limitParam: paramNameSchema,
  offsetParam: paramNameSchema,
  totalPath: rootPathSchema.optional()
});
var cursorPaginationSchema = z6.strictObject({
  mode: z6.literal("cursor"),
  cursorParam: paramNameSchema,
  nextPagePath: rootPathSchema
});
var paginationSchema = z6.discriminatedUnion("mode", [
  pagePaginationSchema,
  offsetPaginationSchema,
  cursorPaginationSchema
]);
var literalEqualsSchema = z6.union([
  z6.string().max(RECIPE_LIMITS.stringLength),
  z6.number().refine(Number.isFinite, { error: "must be a finite number" }),
  z6.boolean(),
  z6.null()
]);
var firstWhereSchema = z6.strictObject({
  field: itemPathSchema,
  equals: literalEqualsSchema,
  select: itemPathSchema.optional()
});
var jsonPathSelectionV2Schema = z6.strictObject({
  path: itemPathSchema,
  transform: transformSchemaV2.optional(),
  sortBy: itemPathSchema.optional(),
  order: z6.enum(["asc", "desc"]).optional(),
  select: itemPathSchema.optional(),
  firstWhere: firstWhereSchema.optional()
}).superRefine((selection, ctx) => {
  if (selection.sortBy === void 0) {
    if (selection.order !== void 0) {
      ctx.addIssue({
        code: "custom",
        message: "order requires sortBy",
        path: ["order"]
      });
    }
    if (selection.select !== void 0) {
      ctx.addIssue({
        code: "custom",
        message: "select requires sortBy",
        path: ["select"]
      });
    }
  }
  if (selection.select !== void 0 && selection.firstWhere !== void 0) {
    ctx.addIssue({
      code: "custom",
      message: "select cannot be combined with firstWhere (use firstWhere.select)",
      path: ["select"]
    });
  }
});
var jsonMapValueSchema = z6.union([
  itemPathSchema,
  z6.strictObject({ path: itemPathSchema, transform: transformSchemaV1.optional() }),
  z6.strictObject({ template: templateSchema, transform: transformSchemaV1.optional() })
]);
var jsonMapValueV2Schema = z6.union([
  itemPathSchema,
  jsonPathSelectionV2Schema,
  z6.strictObject({ template: templateSchema, transform: transformSchemaV2.optional() })
]);
var htmlMapValueSchema = z6.strictObject({
  selector: selectorSchemaV1.optional(),
  attr: z6.string().min(1).max(64).optional(),
  transform: transformSchemaV1.optional()
});
var htmlMapValueV2Schema = z6.strictObject({
  selector: selectorSchemaV2.optional(),
  attr: z6.string().min(1).max(64).optional(),
  transform: transformSchemaV2.optional()
});
var operationBaseFields = {
  request: requestSchema,
  baseUrl: httpsUrlSchema.optional(),
  pagination: paginationSchema.optional(),
  /**
   * Host-derived per-page Referer opt-in. Only the `pages` operation may
   * declare it; the engine derives `referer = <op origin>/` for its pages.
   */
  imageReferer: z6.literal("origin").optional()
};
var jsonOperationSchema = z6.strictObject({
  response: z6.literal("json"),
  ...operationBaseFields,
  items: rootPathSchema,
  context: z6.record(contextNameSchema, rootPathSchema).refine((value) => Object.keys(value).length <= RECIPE_LIMITS.contextEntries, {
    message: `context has more than ${RECIPE_LIMITS.contextEntries} entries`
  }).optional(),
  map: z6.record(z6.string(), jsonMapValueSchema)
});
var htmlOperationSchema = z6.strictObject({
  response: z6.literal("html"),
  ...operationBaseFields,
  items: selectorSchemaV1,
  map: z6.record(z6.string(), htmlMapValueSchema)
});
var operationSchema = z6.discriminatedUnion("response", [
  jsonOperationSchema,
  htmlOperationSchema
]);
var operationV2BaseFields = {
  request: requestV2Schema.optional(),
  /** Ordered multi-step request plan; mutually exclusive with `request`. */
  steps: z6.array(stepV2Schema).min(1).max(RECIPE_LIMITS.steps, {
    message: `an operation may declare at most ${RECIPE_LIMITS.steps} steps`
  }).optional(),
  baseUrl: httpsUrlSchema.optional(),
  pagination: paginationSchema.optional(),
  language: languagePlanSchema.optional(),
  /** Host-derived per-page Referer opt-in. Only the `pages` operation may declare it. */
  imageReferer: z6.literal("origin").optional()
};
var jsonOperationV2Schema = z6.strictObject({
  response: z6.literal("json"),
  ...operationV2BaseFields,
  items: rootPathSchema,
  context: z6.record(contextNameSchema, rootPathSchema).refine((value) => Object.keys(value).length <= RECIPE_LIMITS.contextEntries, {
    message: `context has more than ${RECIPE_LIMITS.contextEntries} entries`
  }).optional(),
  map: z6.record(z6.string(), jsonMapValueV2Schema)
});
var htmlOperationV2Schema = z6.strictObject({
  response: z6.literal("html"),
  ...operationV2BaseFields,
  items: selectorSchemaV2,
  map: z6.record(z6.string(), htmlMapValueV2Schema)
});
var operationV2Schema = z6.discriminatedUnion("response", [
  jsonOperationV2Schema,
  htmlOperationV2Schema
]);
var sectionsSchema = z6.strictObject({
  latest: z6.strictObject({
    operation: z6.literal("browseLatest", {
      error: "latest must reference the browseLatest operation"
    })
  }).optional(),
  popular: z6.strictObject({
    operation: z6.literal("browsePopular", {
      error: "popular must reference the browsePopular operation"
    })
  }).optional()
});
function addOperationIssue(ctx, operation, message, path) {
  ctx.addIssue({
    code: "custom",
    message: `${operation}.${path.join(".")}: ${message}`,
    path: ["operations", operation, ...path]
  });
}
function checkMapOperation(ctx, operation, op) {
  const fields = RECIPE_MAP_FIELDS[operation];
  const allowed = [...fields.required, ...fields.optional];
  for (const key of Object.keys(op.map)) {
    if (!allowed.includes(key)) {
      addOperationIssue(ctx, operation, `unknown map field "${key}"`, ["map", key]);
    }
  }
  for (const key of fields.required) {
    if (!(key in op.map)) {
      addOperationIssue(ctx, operation, `required map field "${key}" is missing`, ["map", key]);
    }
  }
  if (op.response === "json") {
    const contextKeys = new Set(Object.keys(op.context ?? {}));
    for (const [key, entry] of Object.entries(op.map)) {
      if (typeof entry === "string" || !("template" in entry)) continue;
      const parsed = parseTemplate(entry.template);
      if (!parsed.ok) {
        addOperationIssue(ctx, operation, parsed.reason, ["map", key, "template"]);
        continue;
      }
      for (const name of parsed.names) {
        if (name !== "item" && !contextKeys.has(name)) {
          addOperationIssue(
            ctx,
            operation,
            `template placeholder {${name}} is not "item" or a declared context entry`,
            ["map", key, "template"]
          );
        }
      }
    }
  }
}
function checkPaginationOperation(ctx, operation, op, declared) {
  const pagination = op.pagination;
  if (pagination === void 0) return;
  if (declared === void 0) return;
  const requireParam = (name, expected) => {
    const spec = declared[name];
    if (spec === void 0) {
      addOperationIssue(ctx, operation, `pagination param "${name}" is not declared`, [
        "pagination"
      ]);
      return;
    }
    if (spec.type !== expected) {
      addOperationIssue(ctx, operation, `pagination param "${name}" must be ${expected}`, [
        "pagination"
      ]);
    }
  };
  if (pagination.mode === "page") {
    requireParam(pagination.pageParam, "integer");
    if (pagination.limitParam !== void 0) requireParam(pagination.limitParam, "integer");
    return;
  }
  if (pagination.mode === "offset") {
    requireParam(pagination.pageParam, "integer");
    requireParam(pagination.limitParam, "integer");
    requireParam(pagination.offsetParam, "integer");
    return;
  }
  requireParam(pagination.cursorParam, "string");
}
function checkOperation(ctx, operation, op, domains) {
  checkMapOperation(ctx, operation, op);
  const explicitSteps = "steps" in op ? op.steps : void 0;
  const singleRequest = "request" in op ? op.request : void 0;
  if (explicitSteps !== void 0 && singleRequest !== void 0) {
    addOperationIssue(ctx, operation, "declare either request or steps, not both", ["steps"]);
  }
  if (explicitSteps === void 0 && singleRequest === void 0) {
    addOperationIssue(ctx, operation, "an operation needs a request or steps", ["request"]);
  }
  if ((operation === "browseLatest" || operation === "browsePopular") && explicitSteps !== void 0) {
    addOperationIssue(
      ctx,
      operation,
      "browse operations are single-request and cannot declare steps",
      ["steps"]
    );
  }
  const steps = explicitSteps !== void 0 ? explicitSteps.map((step, index) => ({
    request: step,
    index,
    explicit: true
  })) : singleRequest !== void 0 ? [{ request: singleRequest, index: 0, explicit: false }] : [];
  const finalStep = steps[steps.length - 1];
  checkPaginationOperation(ctx, operation, op, finalStep?.request.params);
  if ((operation === "browseLatest" || operation === "browsePopular") && steps.length > 0 && steps[0].request.method !== "GET") {
    addOperationIssue(ctx, operation, "browse operations must use GET", ["request", "method"]);
  }
  if (op.baseUrl !== void 0) {
    if (!URL.canParse(op.baseUrl)) {
      addOperationIssue(ctx, operation, "baseUrl is not a valid URL", ["baseUrl"]);
    } else {
      const host = new URL(op.baseUrl).hostname;
      if (!isDeclaredRecipeHost(domains, host)) {
        addOperationIssue(ctx, operation, `baseUrl host "${host}" is not in domains`, ["baseUrl"]);
      }
    }
  }
  if (operation !== "pages" && op.imageReferer !== void 0) {
    addOperationIssue(ctx, operation, "imageReferer is only allowed on the pages operation", [
      "imageReferer"
    ]);
  }
  for (const step of steps) {
    const derived = /* @__PURE__ */ new Set();
    if (op.pagination?.mode === "offset" && step === finalStep) {
      derived.add(op.pagination.pageParam);
    }
    const parsed = parseTemplate(step.request.url);
    if (parsed.ok) {
      const body = step.request.body;
      if (body !== void 0) {
        const fields = body.kind === "graphql" ? body.variables : body.fields;
        for (const value of Object.values(fields ?? {})) {
          if (typeof value === "object" && value !== null && "param" in value) {
            derived.add(value.param);
          }
        }
      }
      for (const name of Object.keys(step.request.params)) {
        const spec = step.request.params[name];
        const from = spec?.from;
        if (typeof from === "string") {
          const ref = parseRecipeStepRef(from);
          if (ref.ok && ref.stepIndex >= step.index) {
            addOperationIssue(
              ctx,
              operation,
              `param "${name}" must reference an earlier declared step (no self or forward references)`,
              step.explicit ? ["steps", step.index, "params", name, "from"] : ["request", "params", name, "from"]
            );
          }
        }
        if (!parsed.names.includes(name) && !derived.has(name)) {
          addOperationIssue(
            ctx,
            operation,
            `declared param "${name}" is not used in the url template`,
            step.explicit ? ["steps", step.index, "params", name] : ["request", "params", name]
          );
        }
      }
    }
    if (parsed.ok && parsed.names.length === 0 && URL.canParse(step.request.url)) {
      const host = new URL(step.request.url).hostname;
      if (!isDeclaredRecipeHost(domains, host)) {
        addOperationIssue(
          ctx,
          operation,
          `request host "${host}" is not in domains`,
          step.explicit ? ["steps", step.index, "url"] : ["request", "url"]
        );
      }
    }
  }
}
function checkLanguagePlanFor(ctx, operation, plan, request, path) {
  if (plan === void 0 || plan.mode === "none") return;
  if (plan.mode === "full-feed") {
    if (operation !== "chapters") {
      addOperationIssue(ctx, operation, "full-feed is only supported for chapters", path);
      return;
    }
    if (plan.localFilter === void 0) {
      addOperationIssue(
        ctx,
        operation,
        "a full-feed chapters operation must declare localFilter: chapter-language",
        path
      );
    }
    return;
  }
  if (Object.prototype.hasOwnProperty.call(request.params, plan.queryParam)) {
    addOperationIssue(
      ctx,
      operation,
      `language query param "${plan.queryParam}" is also a declared request param`,
      [...path, "queryParam"]
    );
    return;
  }
  const queryStart = request.url.indexOf("?");
  if (queryStart >= 0) {
    const query = request.url.slice(queryStart + 1);
    const names = new URLSearchParams(query).keys();
    for (const name of names) {
      if (name === plan.queryParam) {
        addOperationIssue(
          ctx,
          operation,
          `language query param "${plan.queryParam}" already appears in the URL template`,
          [...path, "queryParam"]
        );
        return;
      }
    }
  }
}
function checkLanguagePlan(ctx, operation, op) {
  if (op.steps !== void 0) {
    const last = op.steps.length - 1;
    for (let index = 0; index < op.steps.length; index += 1) {
      const step = op.steps[index];
      const { language, ...request } = step;
      checkLanguagePlanFor(ctx, operation, language, request, [
        "steps",
        index,
        "language"
      ]);
    }
    if (op.language !== void 0) {
      if (op.steps[last]?.language !== void 0) {
        addOperationIssue(
          ctx,
          operation,
          "language is already declared by the final step; declare it once",
          ["language"]
        );
      } else {
        const { ...finalRequest } = op.steps[last];
        checkLanguagePlanFor(ctx, operation, op.language, finalRequest, [
          "language"
        ]);
      }
    }
    return;
  }
  if (op.request === void 0) return;
  checkLanguagePlanFor(ctx, operation, op.language, op.request, ["language"]);
}
var operationsSchema = z6.strictObject({
  search: operationSchema.optional(),
  detail: operationSchema.optional(),
  chapters: operationSchema.optional(),
  pages: operationSchema.optional()
});
var operationsV2Schema = z6.strictObject({
  search: operationV2Schema.optional(),
  detail: operationV2Schema.optional(),
  chapters: operationV2Schema.optional(),
  pages: operationV2Schema.optional(),
  browseLatest: operationV2Schema.optional(),
  browsePopular: operationV2Schema.optional()
});
var LANGUAGE_SYNTAX = /^[A-Za-z]{2,8}(?:-[A-Za-z0-9]{1,8})*$/;
var languageAliasesSchema = z6.record(
  z6.string().min(1).max(MAX_LANGUAGE_TAG_LENGTH),
  z6.string().min(1).max(MAX_LANGUAGE_TAG_LENGTH)
).superRefine((aliases, ctx) => {
  const entries = Object.entries(aliases);
  if (entries.length > 32) {
    ctx.addIssue({ code: "custom", message: "languageAliases has too many entries" });
    return;
  }
  const seen = /* @__PURE__ */ new Set();
  for (const [raw, target] of entries) {
    if (!LANGUAGE_SYNTAX.test(raw)) {
      ctx.addIssue({
        code: "custom",
        message: "must be a language-tag-shaped code",
        path: [raw]
      });
      continue;
    }
    const lowered = raw.toLowerCase();
    if (seen.has(lowered)) {
      ctx.addIssue({ code: "custom", message: "duplicate alias", path: [raw] });
      continue;
    }
    seen.add(lowered);
    const canonical = normalizeLanguageTag(target);
    if (canonical === void 0 || canonical !== target) {
      ctx.addIssue({ code: "custom", message: "must be a canonical language code", path: [raw] });
    }
  }
});
var recipeLanguagesV1Schema = z6.array(z6.string().min(2).max(35), { error: "languages must be an array" }).min(1, { error: "languages must not be empty" });
var recipeLanguagesV2Schema = z6.array(z6.string().min(2).max(MAX_LANGUAGE_TAG_LENGTH), { error: "languages must be an array" }).min(1, { error: "languages must not be empty" }).max(64, { error: "languages has too many entries" }).superRefine((languages, ctx) => {
  const seen = /* @__PURE__ */ new Set();
  languages.forEach((language, index) => {
    const canonical = normalizeLanguageTag(language);
    if (canonical === void 0 || canonical !== language) {
      ctx.addIssue({
        code: "custom",
        message: "must be a canonical language code",
        path: [index]
      });
      return;
    }
    if (seen.has(language)) {
      ctx.addIssue({ code: "custom", message: "duplicate language", path: [index] });
      return;
    }
    seen.add(language);
  });
});
var contentFlagsSchema = z6.strictObject({
  nsfw: z6.boolean(),
  suggestive: z6.boolean(),
  violence: z6.boolean()
});
var capabilitiesSchema = z6.array(z6.enum(RECIPE_OPERATIONS), { error: "capabilities must be an array of operations" }).min(1).max(RECIPE_OPERATIONS.length);
var recipeIdentityShape = {
  id: z6.string().refine(isSlug, {
    error: "must be a lowercase slug (a-z, 0-9, single hyphens)"
  }),
  name: z6.string().min(1).max(120),
  version: z6.string().refine(isSemver, { error: "must be a three-part numeric version" }),
  source: httpsUrlSchema,
  domains: z6.array(z6.string(), { error: "domains must be an array" }).min(1, { error: "domains must not be empty" }).max(32, { error: "domains has too many entries" }).superRefine((domains, ctx) => {
    const seen = /* @__PURE__ */ new Set();
    domains.forEach((domain, index) => {
      if (domain !== domain.toLowerCase()) {
        ctx.addIssue({ code: "custom", message: "must be lowercase", path: [index] });
        return;
      }
      const normalized = normalizeRecipeDomain(domain);
      if (!normalized.ok) {
        ctx.addIssue({ code: "custom", message: normalized.reason, path: [index] });
        return;
      }
      if (seen.has(normalized.value)) {
        ctx.addIssue({ code: "custom", message: "duplicate domain", path: [index] });
        return;
      }
      seen.add(normalized.value);
    });
  }),
  languageAliases: languageAliasesSchema.optional(),
  contentFlags: contentFlagsSchema,
  capabilities: capabilitiesSchema
};
function checkRecipeOperations(recipe, ctx, languagePlan) {
  const declared = new Set(recipe.capabilities);
  if (declared.size !== recipe.capabilities.length) {
    ctx.addIssue({
      code: "custom",
      message: "capabilities must not repeat",
      path: ["capabilities"]
    });
  }
  const operationNames = RECIPE_OPERATIONS.filter((name) => recipe.operations[name] !== void 0);
  for (const name of operationNames) {
    if (!declared.has(name)) {
      ctx.addIssue({
        code: "custom",
        message: `operation "${name}" is not declared in capabilities`,
        path: ["operations", name]
      });
    }
  }
  for (const name of recipe.capabilities) {
    if (recipe.operations[name] === void 0) {
      ctx.addIssue({
        code: "custom",
        message: `capability "${name}" has no operation`,
        path: ["operations", name]
      });
    }
  }
  if (operationNames.length === 0) {
    ctx.addIssue({
      code: "custom",
      message: "at least one operation is required",
      path: ["operations"]
    });
  }
  for (const name of operationNames) {
    const operation = recipe.operations[name];
    if (operation === void 0) continue;
    checkOperation(ctx, name, operation, recipe.domains);
    if (languagePlan) checkLanguagePlan(ctx, name, operation);
  }
  if (languagePlan && recipe.sections !== void 0) {
    const sectionOperation = (section) => {
      const reference = recipe.sections?.[section]?.operation;
      if (reference === void 0) return;
      if (recipe.operations[reference] === void 0 || !declared.has(reference)) {
        ctx.addIssue({
          code: "custom",
          message: `section "${section}" references an undeclared operation "${reference}"`,
          path: ["sections", section, "operation"]
        });
      }
    };
    sectionOperation("latest");
    sectionOperation("popular");
  }
}
var recipeDocumentV1Schema = z6.strictObject({
  schemaVersion: z6.literal(RECIPE_SCHEMA_VERSION_V1, {
    error: `schemaVersion must be ${RECIPE_SCHEMA_VERSION_V1}`
  }),
  ...recipeIdentityShape,
  languages: recipeLanguagesV1Schema,
  operations: operationsSchema
}).superRefine((recipe, ctx) => checkRecipeOperations(recipe, ctx, false));
var recipeDocumentV2Schema = z6.strictObject({
  schemaVersion: z6.literal(RECIPE_SCHEMA_VERSION, {
    error: `schemaVersion must be ${RECIPE_SCHEMA_VERSION}`
  }),
  ...recipeIdentityShape,
  languages: recipeLanguagesV2Schema,
  operations: operationsV2Schema,
  sections: sectionsSchema.optional()
}).superRefine((recipe, ctx) => checkRecipeOperations(recipe, ctx, true));
function estimateDocumentBytes(value) {
  const seen = /* @__PURE__ */ new WeakSet();
  let bytes = 0;
  const stack = [value];
  while (stack.length > 0) {
    const entry = stack.pop();
    if (typeof entry === "string") {
      bytes += utf8ByteLength(entry) + 2;
    } else if (entry === null || typeof entry === "number" || typeof entry === "boolean") {
      bytes += 8;
    } else if (typeof entry === "object") {
      if (seen.has(entry)) return "cycle";
      seen.add(entry);
      if (Array.isArray(entry)) {
        for (const item of entry) stack.push(item);
      } else {
        for (const [key, item] of Object.entries(entry)) {
          bytes += utf8ByteLength(key) + 4;
          stack.push(item);
        }
      }
    } else {
      bytes += 8;
    }
    if (bytes > RECIPE_LIMITS.documentBytes) return bytes;
  }
  return bytes;
}
function flattenIssues(issues) {
  const out = [];
  for (const issue of issues) {
    if (issue.code === "invalid_union") {
      for (const group of issue.errors) out.push(...flattenIssues(group));
      out.push(issue);
      continue;
    }
    out.push(issue);
  }
  return out;
}
function firstIssue(error) {
  let best;
  for (const issue of flattenIssues(error.issues)) {
    if (best === void 0 || issue.path.length > best.path.length) best = issue;
  }
  if (best === void 0) return { path: "", message: "recipe is invalid" };
  const parts = best.path.map(String);
  if (best.code === "unrecognized_keys") parts.push(...best.keys);
  return { path: parts.join("."), message: best.message };
}
function validateRecipeDocument(input) {
  const schemaVersion = typeof input === "object" && input !== null && !Array.isArray(input) ? input.schemaVersion : void 0;
  if (typeof input === "object" && input !== null && !Array.isArray(input) && "schemaVersion" in input && !RECIPE_SUPPORTED_SCHEMA_VERSIONS.includes(schemaVersion)) {
    return err(
      recipeError(
        RECIPE_ERROR_CODES.unsupportedVersion,
        `Recipe schemaVersion ${String(schemaVersion)} is not supported (expected ${RECIPE_SUPPORTED_SCHEMA_VERSIONS.join(" or ")}).`,
        { path: "schemaVersion" }
      )
    );
  }
  const size = estimateDocumentBytes(input);
  if (size === "cycle") {
    return err(
      recipeError(RECIPE_ERROR_CODES.invalid, "Recipe document contains a cycle.", {
        path: "$"
      })
    );
  }
  if (size > RECIPE_LIMITS.documentBytes) {
    return err(
      recipeError(
        RECIPE_ERROR_CODES.documentTooLarge,
        `Recipe document exceeds ${RECIPE_LIMITS.documentBytes} bytes.`,
        { size }
      )
    );
  }
  const parsed = schemaVersion === RECIPE_SCHEMA_VERSION_V1 ? recipeDocumentV1Schema.safeParse(input) : schemaVersion === RECIPE_SCHEMA_VERSION ? recipeDocumentV2Schema.safeParse(input) : recipeDocumentV1Schema.safeParse(input);
  if (!parsed.success) {
    const issue = firstIssue(parsed.error);
    return err(
      recipeError(
        RECIPE_ERROR_CODES.invalid,
        `Recipe is invalid${issue.path.length > 0 ? ` at ${issue.path}` : ""}: ${issue.message}`,
        { path: issue.path, reason: issue.message }
      )
    );
  }
  return ok(parsed.data);
}
function parseRecipeDocument(text) {
  const bytes = utf8ByteLength(text);
  if (bytes > RECIPE_LIMITS.documentBytes) {
    return err(
      recipeError(
        RECIPE_ERROR_CODES.documentTooLarge,
        `Recipe document exceeds ${RECIPE_LIMITS.documentBytes} bytes.`,
        { size: bytes }
      )
    );
  }
  const parsed = parseBoundedJson(text, RECIPE_LIMITS.documentBytes);
  if (!parsed.ok) {
    if (parsed.reason === "too_large") {
      return err(
        recipeError(
          RECIPE_ERROR_CODES.documentTooLarge,
          `Recipe document exceeds ${RECIPE_LIMITS.documentBytes} bytes.`,
          { size: bytes }
        )
      );
    }
    return err(
      recipeError(RECIPE_ERROR_CODES.invalid, "Recipe document is not valid JSON.", {
        path: "$",
        offset: parsed.offset
      })
    );
  }
  return validateRecipeDocument(parsed.value);
}

// ../mangaverse/packages/extensions-sdk/src/recipe/canonical.ts
function sortedValue(value) {
  if (Array.isArray(value)) return value.map(sortedValue);
  if (value === null || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value).sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0).map(([key, entry]) => [key, sortedValue(entry)])
  );
}
function canonicalDocumentText(document) {
  return JSON.stringify(sortedValue(document));
}
async function sha256Hex(text) {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  const view = new Uint8Array(digest);
  let hex = "";
  for (const byte of view) hex += byte.toString(16).padStart(2, "0");
  return hex;
}
function recipeDocumentDigest(document) {
  return sha256Hex(canonicalDocumentText(document));
}

// ../mangaverse/packages/extensions/src/core/registry-signatures.ts
import * as z7 from "zod";

// ../mangaverse/packages/extensions-sdk/src/recipe/rpc.ts
var RECIPE_RPC_LIMITS = {
  /** Largest serialized message either side may send. */
  messageBytes: 4 * 1024 * 1024,
  /** Largest `run` params object. */
  paramsBytes: 16 * 1024,
  /** Most requests one job may make. v1 recipes make one; a v2 feed may page. */
  requestsPerJob: 20,
  /** Most response bytes one job may receive across all its requests. */
  responseBytesPerJob: 8 * 1024 * 1024,
  /** Most request headers one `request` message may carry. */
  requestHeaders: RECIPE_ALLOWED_HEADERS.length,
  /** Longest error text forwarded to the other side. */
  errorMessageLength: 300,
  /** Longest error detail string. */
  errorDetailLength: 200,
  /** Most error detail entries. */
  errorDetails: 16,
  /** Longest job, generation, provider and request id. */
  idLength: 96
};

// ../mangaverse/packages/extensions-sdk/src/recipe/worker-runtime.ts
var STRUCTURAL_HOST_CODES = /* @__PURE__ */ new Set([
  RECIPE_ERROR_CODES.rpcProtocol,
  RECIPE_ERROR_CODES.rpcPayloadInvalid,
  RECIPE_ERROR_CODES.rpcDigestMismatch,
  RECIPE_ERROR_CODES.rpcRequestDenied,
  RECIPE_ERROR_CODES.rpcRequestLimit,
  RECIPE_ERROR_CODES.rpcMessageTooLarge,
  RECIPE_ERROR_CODES.rpcStale,
  RECIPE_ERROR_CODES.rpcVersionMismatch,
  RECIPE_ERROR_CODES.responseLimit,
  RECIPE_ERROR_CODES.itemLimit,
  RECIPE_ERROR_CODES.grantDenied,
  RECIPE_ERROR_CODES.languageUnsupported,
  RECIPE_ERROR_CODES.continuationInvalid,
  RECIPE_ERROR_CODES.budgetLimit
]);

// ../mangaverse/packages/extensions/src/core/registry-signatures.ts
var DESCRIPTOR_FORMAT_VERSION = 2;
var CATALOG_TRUST_FORMAT_VERSION = 1;
var DESCRIPTOR_SIGNING_DOMAIN = "mangaverse.descriptor.v2";
var PUBLISHER_KEY_FINGERPRINT_DOMAIN = "mangaverse.publisher-key.v1";
var IDENTIFIER_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;
var PROVIDER_ID_PATTERN = /^[a-z0-9][a-z0-9._-]{0,127}$/;
var VERSION_PATTERN = /^\d+\.\d+\.\d+$/;
var DIGEST_PATTERN = /^[0-9a-f]{64}$/;
var FINGERPRINT_PATTERN = /^[A-Za-z0-9_-]{43}$/;
var BASE64URL_PATTERN = /^[A-Za-z0-9_-]+$/;
var BASE64URL_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
var RECIPE_PERMISSIONS = ["network.http", "storage.local"];
var identifierSchema = z7.string().min(1).max(128).regex(IDENTIFIER_PATTERN, { error: "must be a bounded identifier" });
var providerIdSchema = z7.string().min(1).max(128).regex(PROVIDER_ID_PATTERN, { error: "must be a provider slug" });
var versionSchema = z7.string().regex(VERSION_PATTERN, { error: "must be a three-part numeric version" });
var digestSchema = z7.string().regex(DIGEST_PATTERN, { error: "must be a lowercase SHA-256 hex digest" });
var timestampSchema = z7.string().min(1).max(64).refine((value) => Number.isFinite(Date.parse(value)), { error: "must be an ISO timestamp" });
var base64UrlBytesSchema = (byteLength) => z7.string().min(1).max(512).refine((value) => base64UrlByteLength(value) === byteLength, {
  error: `must be base64url for ${byteLength} bytes`
});
var publicKeySchema = base64UrlBytesSchema(32);
var signatureSchema = base64UrlBytesSchema(64);
var domainSchema = z7.string().min(1).max(253).refine(isProviderDomainPattern, { error: "must be a bare hostname or *.wildcard" });
var httpsLocatorSchema = z7.string().min(1).max(2048).refine(
  (value) => {
    if (!URL.canParse(value)) return false;
    const url2 = new URL(value);
    return url2.protocol === "https:" && url2.username === "" && url2.password === "" && url2.hostname.length > 0;
  },
  { error: "must be a public HTTPS locator without credentials" }
);
var contentFlagsSchema2 = z7.strictObject({
  nsfw: z7.boolean(),
  suggestive: z7.boolean(),
  violence: z7.boolean()
});
var rotatedFromSchema = z7.strictObject({
  keyId: identifierSchema,
  signature: signatureSchema
});
var publisherKeyRecordSchema = z7.strictObject({
  keyId: identifierSchema,
  publisherId: identifierSchema,
  algorithm: z7.literal("Ed25519"),
  publicKey: publicKeySchema,
  status: z7.enum(["active", "revoked"]),
  validFrom: timestampSchema.optional(),
  validUntil: timestampSchema.optional(),
  rotatedFrom: rotatedFromSchema.optional()
});
var manualPublisherKeyInputSchema = z7.strictObject({
  publisherId: identifierSchema,
  keyId: identifierSchema,
  publicKey: publicKeySchema
});
var fingerprintSchema = z7.string().regex(FINGERPRINT_PATTERN, { error: "must be a base64url SHA-256 key fingerprint" });
var catalogKeyPinSchema = z7.strictObject({
  publisherId: identifierSchema,
  keyId: identifierSchema,
  record: publisherKeyRecordSchema,
  fingerprint: fingerprintSchema,
  trusted: z7.boolean(),
  firstSeenAt: timestampSchema,
  verifiedAt: timestampSchema.optional(),
  rotatedFromKeyId: identifierSchema.optional()
}).refine((pin) => pin.record.keyId === pin.keyId && pin.record.publisherId === pin.publisherId, {
  error: "key pin record must match its publisher and key id"
});
var catalogTrustRootSchema = z7.strictObject({
  formatVersion: z7.literal(CATALOG_TRUST_FORMAT_VERSION),
  keys: z7.array(publisherKeyRecordSchema).max(64),
  revokedKeys: z7.array(identifierSchema).max(128).optional(),
  revokedDigests: z7.array(digestSchema).max(128).optional()
});
var signedRecipeDescriptorSchema = z7.strictObject({
  formatVersion: z7.literal(DESCRIPTOR_FORMAT_VERSION),
  descriptorType: z7.literal("recipe"),
  registryId: identifierSchema,
  publisherId: identifierSchema,
  providerId: providerIdSchema,
  version: versionSchema,
  revision: z7.number().int().min(1).max(Number.MAX_SAFE_INTEGER),
  keyId: identifierSchema,
  digest: digestSchema,
  artifactLocator: httpsLocatorSchema,
  minHostVersion: versionSchema.optional(),
  validFrom: timestampSchema.optional(),
  validUntil: timestampSchema.optional(),
  declaredDomains: z7.array(domainSchema).min(1).max(32),
  permissions: z7.array(identifierSchema).min(1).max(16),
  operations: z7.array(z7.enum(RECIPE_OPERATIONS)).min(1).max(RECIPE_OPERATIONS.length),
  languages: z7.array(z7.string().min(1).max(35)).min(1).max(64),
  contentFlags: contentFlagsSchema2,
  signature: signatureSchema
});
var revisionRecordSchema = z7.strictObject({
  publisherId: identifierSchema,
  providerId: providerIdSchema,
  descriptorType: z7.literal("recipe"),
  revision: z7.number().int().min(1).max(Number.MAX_SAFE_INTEGER),
  digest: digestSchema
});
var registryTrustSchema = z7.strictObject({
  fingerprint: digestSchema,
  trusted: z7.boolean()
});
var catalogTrustStateSchema = z7.strictObject({
  formatVersion: z7.literal(CATALOG_TRUST_FORMAT_VERSION),
  revisions: z7.record(z7.string().min(1).max(300), revisionRecordSchema),
  revokedKeyIds: z7.array(identifierSchema).max(256),
  revokedDigests: z7.array(digestSchema).max(256),
  revokedKeyFingerprints: z7.array(fingerprintSchema).max(256).default([]),
  customKeys: z7.array(publisherKeyRecordSchema).max(64),
  pinnedKeys: z7.record(z7.string().min(1).max(300), catalogKeyPinSchema).default({}),
  registries: z7.record(z7.string().max(2048), registryTrustSchema)
});
function parseSignedRecipeDescriptor(input) {
  if (isPlainObject(input) && (input["signature"] === void 0 || input["signature"] === "")) {
    return err(
      createAppError({
        code: "extensions.catalog.signature_required",
        message: "A signed descriptor requires a publisher signature."
      })
    );
  }
  const parsed = signedRecipeDescriptorSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const path = issue?.path.join(".") ?? "";
    return err(
      createAppError({
        code: "extensions.catalog.descriptor_invalid",
        message: path.length > 0 ? `Signed descriptor is invalid at ${path}: ${issue?.message ?? "invalid value"}.` : "Signed descriptor is invalid.",
        details: { path }
      })
    );
  }
  return ok(parsed.data);
}
function base64UrlByteLength(value) {
  if (value.length === 0 || !BASE64URL_PATTERN.test(value)) return void 0;
  const remainder = value.length % 4;
  if (remainder === 1) return void 0;
  return Math.floor(value.length * 6 / 8);
}
function decodeBase64Url(value) {
  if (value.length === 0 || !BASE64URL_PATTERN.test(value) || value.length % 4 === 1) return null;
  const out = [];
  let accumulator = 0;
  let bits = 0;
  for (const char of value) {
    const index = BASE64URL_ALPHABET.indexOf(char);
    if (index < 0) return null;
    accumulator = accumulator << 6 | index;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out.push(accumulator >> bits & 255);
    }
  }
  if (bits > 0) {
    const mask = (1 << bits) - 1;
    if ((accumulator & mask) !== 0) return null;
  }
  return Uint8Array.from(out);
}
function encodeBase64Url(bytes) {
  let out = "";
  for (let index = 0; index < bytes.length; index += 3) {
    const b0 = bytes[index] ?? 0;
    const b1 = bytes[index + 1];
    const b2 = bytes[index + 2];
    out += BASE64URL_ALPHABET.charAt(b0 >> 2);
    out += BASE64URL_ALPHABET.charAt((b0 & 3) << 4 | (b1 ?? 0) >> 4);
    if (b1 === void 0) break;
    out += BASE64URL_ALPHABET.charAt((b1 & 15) << 2 | (b2 ?? 0) >> 6);
    if (b2 === void 0) break;
    out += BASE64URL_ALPHABET.charAt(b2 & 63);
  }
  return out;
}
function domainPrefix(domain, payload) {
  return `${domain}
${canonicalDocumentText(payload)}`;
}
function publisherKeyFingerprintText(record3) {
  return domainPrefix(PUBLISHER_KEY_FINGERPRINT_DOMAIN, {
    algorithm: record3.algorithm,
    keyId: record3.keyId,
    publicKey: record3.publicKey,
    publisherId: record3.publisherId
  });
}
function publisherKeyFingerprintBytes(record3) {
  return new TextEncoder().encode(publisherKeyFingerprintText(record3));
}
function publisherKeyFingerprint(record3, subtleOption) {
  const subtle = subtleOption === void 0 ? globalThis.crypto?.subtle : subtleOption ?? void 0;
  if (subtle === void 0 || typeof subtle.digest !== "function") {
    return Promise.resolve(
      err(
        catalogError(
          "extensions.catalog.crypto_unsupported",
          "SHA-256 key fingerprinting is not supported by this runtime."
        )
      )
    );
  }
  return subtle.digest("SHA-256", toBufferSource(publisherKeyFingerprintBytes(record3))).then(
    (hash) => ok(encodeBase64Url(new Uint8Array(hash))),
    () => err(
      catalogError(
        "extensions.catalog.crypto_unsupported",
        "SHA-256 key fingerprinting is not supported by this runtime."
      )
    )
  );
}
function displayPublisherKeyFingerprint(fingerprint) {
  const bytes = decodeBase64Url(fingerprint);
  if (bytes === null) return fingerprint;
  const display = encodeBase64Url(bytes.slice(0, 16));
  const groups = display.match(/.{1,4}/g);
  return groups === null ? display : groups.join(" ");
}
function descriptorSigningText(descriptor) {
  const { signature: _signature, ...signed } = descriptor;
  return domainPrefix(DESCRIPTOR_SIGNING_DOMAIN, signed);
}
function descriptorSigningBytes(descriptor) {
  return new TextEncoder().encode(descriptorSigningText(descriptor));
}
function toBufferSource(bytes) {
  const copy = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(copy).set(bytes);
  return copy;
}
function catalogError(code, message, details) {
  return createAppError({
    code,
    message,
    ...details !== void 0 ? { details } : {}
  });
}
function sameStringSet(left, right) {
  if (left.length !== right.length) return false;
  const a = [...new Set(left)].sort();
  const b = [...new Set(right)].sort();
  return a.length === b.length && a.every((value, index) => value === b[index]);
}
function verifyDescriptorAgainstRecipe(descriptor, recipe) {
  return recipeDocumentDigest(recipe).then((digest) => {
    if (descriptor.digest !== digest) {
      return err(
        catalogError(
          "extensions.catalog.artifact_digest_mismatch",
          "The recipe artifact does not match the signed descriptor digest."
        )
      );
    }
    if (descriptor.providerId !== recipe.id || descriptor.version !== recipe.version) {
      return err(
        catalogError(
          "extensions.catalog.artifact_mismatch",
          "The recipe identity does not match the signed descriptor."
        )
      );
    }
    if (!sameStringSet(descriptor.declaredDomains, recipe.domains)) {
      return err(
        catalogError(
          "extensions.catalog.artifact_mismatch",
          "The recipe domains do not match the signed descriptor."
        )
      );
    }
    if (!sameStringSet(descriptor.languages, recipe.languages)) {
      return err(
        catalogError(
          "extensions.catalog.artifact_mismatch",
          "The recipe languages do not match the signed descriptor."
        )
      );
    }
    if (!sameStringSet(descriptor.operations, recipe.capabilities)) {
      return err(
        catalogError(
          "extensions.catalog.artifact_mismatch",
          "The recipe capabilities do not match the signed descriptor."
        )
      );
    }
    if (!sameStringSet(descriptor.permissions, RECIPE_PERMISSIONS)) {
      return err(
        catalogError(
          "extensions.catalog.artifact_mismatch",
          "The signed descriptor permissions are not the recipe permission set."
        )
      );
    }
    const flags = recipe.contentFlags;
    if (descriptor.contentFlags.nsfw !== flags.nsfw || descriptor.contentFlags.suggestive !== flags.suggestive || descriptor.contentFlags.violence !== flags.violence) {
      return err(
        catalogError(
          "extensions.catalog.artifact_mismatch",
          "The recipe content flags do not match the signed descriptor."
        )
      );
    }
    return ok(void 0);
  });
}
export {
  canonicalDocumentText,
  descriptorSigningBytes,
  displayPublisherKeyFingerprint,
  parseRecipeDocument,
  parseSignedRecipeDescriptor,
  publisherKeyFingerprint,
  recipeDocumentDigest,
  verifyDescriptorAgainstRecipe
};
