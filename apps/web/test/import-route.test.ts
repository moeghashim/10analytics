import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { POST } from "../app/api/import/route";

describe("POST /api/import", () => {
	it("imports a CSV file and refreshes the semantic catalog", async () => {
		const tempDirectory = await mkdtemp(path.join(os.tmpdir(), "analytics-web-"));
		process.env.ANALYTICS_PROJECT_ROOT = tempDirectory;
		await writeFile(path.join(tempDirectory, "package.json"), JSON.stringify({ name: "10analytics" }, null, 2));

		try {
			const formData = new FormData();
			formData.set("name", "Uploaded Dataset");
			formData.set(
				"file",
				new File(
					[
						`date,month,segment,channel,revenue,orders,customers,refunds,adSpend
2026-04-01,2026-04,Startup,Search,12000,90,70,250,1800`,
					],
					"dataset.csv",
					{ type: "text/csv" },
				),
			);
			const request = {
				formData: async () => formData,
			} as unknown as Request;
			const response = await POST(request);
			const payload = (await response.json()) as {
				dataset: { id: string };
				catalog: { datasets: Array<{ id: string }> };
			};
			expect(payload.catalog.datasets.some((dataset) => dataset.id === payload.dataset.id)).toBe(true);
		} finally {
			delete process.env.ANALYTICS_PROJECT_ROOT;
			await rm(tempDirectory, { recursive: true, force: true });
		}
	});
});
