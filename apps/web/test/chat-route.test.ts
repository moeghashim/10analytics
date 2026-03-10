import { describe, expect, it } from "vitest";

import { POST } from "../app/api/chat/route";

describe("POST /api/chat", () => {
	it("streams a response with analytics data for starter prompts", async () => {
		const request = new Request("http://localhost/api/chat", {
			method: "POST",
			body: JSON.stringify({
				datasetId: "demo-business",
				messages: [
					{
						id: "1",
						role: "user",
						parts: [{ type: "text", text: "How is my business doing?" }],
					},
				],
			}),
		});

		const response = await POST(request);
		const body = await response.text();
		expect(body).toContain("data-analytics");
		expect(body).toContain("business_overview");
	});
});
