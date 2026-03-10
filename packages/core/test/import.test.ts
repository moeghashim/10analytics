import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import { ingestCsv, listDatasets, runTinybirdQuery } from "../src/index.js";

const SAMPLE_CSV = `date,month,segment,channel,revenue,orders,customers,refunds,adSpend
2026-04-01,2026-04,Startup,Search,12000,90,70,250,1800
2026-04-01,2026-04,Startup,Email,8000,65,50,120,600`;

test("ingestCsv persists an uploaded dataset and makes it queryable", async () => {
	const tempDirectory = await mkdtemp(path.join(os.tmpdir(), "analytics-core-"));
	process.env.ANALYTICS_PROJECT_ROOT = tempDirectory;

	try {
		const dataset = await ingestCsv({ name: "Upload Smoke Test", content: SAMPLE_CSV });
		const datasets = await listDatasets();
		const imported = datasets.find((entry) => entry.id === dataset.id);
		assert.ok(imported);

		const result = await runTinybirdQuery({
			question: "How is my business doing?",
			datasetId: dataset.id,
		});
		assert.equal(result.status, "success");
		assert.equal(result.datasetId, dataset.id);
	} finally {
		delete process.env.ANALYTICS_PROJECT_ROOT;
		await rm(tempDirectory, { recursive: true, force: true });
	}
});
