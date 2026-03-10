import assert from "node:assert/strict";
import test from "node:test";

import { loadSemanticCatalog } from "../src/catalog.js";

test("loadSemanticCatalog exposes datasets, prompts, and pipe metadata", async () => {
	const catalog = await loadSemanticCatalog();
	assert.ok(catalog.datasets.length >= 1);
	assert.ok(catalog.starterPrompts.includes("How is my business doing?"));
	assert.ok(catalog.pipes.some((pipe) => pipe.id === "business_overview"));
});
