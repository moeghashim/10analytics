import assert from "node:assert/strict";
import test from "node:test";

import { runTinybirdQuery } from "../src/query-engine.js";

test("overview questions return the business overview artifact with metrics and chart", async () => {
	const result = await runTinybirdQuery({ question: "How is my business doing?" });
	assert.equal(result.status, "success");
	assert.equal(result.pipeId, "business_overview");
	assert.ok(result.metrics.length >= 3);
	assert.equal(result.chart?.kind, "line");
	assert.ok(result.table);
});

test("ambiguous questions return a clarification response", async () => {
	const result = await runTinybirdQuery({ question: "What should I look at?" });
	assert.equal(result.status, "needs-clarification");
	assert.equal(result.pipeId, undefined);
	assert.ok(result.followUps.length >= 1);
});
