import assert from "node:assert/strict";
import test from "node:test";

import { runEvalSuite } from "../src/evals.js";

test("runEvalSuite passes the baseline routing checks", async () => {
	const report = await runEvalSuite();
	assert.equal(report.passed, true);
	assert.ok(report.results.every((result) => result.passed));
});
