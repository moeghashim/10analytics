import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ArtifactCard } from "../components/artifact-card";

describe("ArtifactCard", () => {
	it("renders metric cards, SQL preview, and follow-ups", () => {
		render(
			<ArtifactCard
				artifact={{
					status: "success",
					datasetId: "demo-business",
					datasetName: "Executive Demo Dataset",
					question: "How is my business doing?",
					pipeId: "business_overview",
					pipeTitle: "Business Overview",
					pipeDescription: "KPI summary",
					sql: "SELECT * FROM demo_business;",
					summary: "Summary",
					metrics: [{ label: "Revenue", value: "$100", tone: "positive" }],
					chart: {
						kind: "line",
						title: "Monthly revenue",
						xLabel: "Month",
						yLabel: "Revenue",
						data: [{ label: "2026-03", value: 100 }],
					},
					table: {
						title: "Result preview",
						columns: ["Channel"],
						rows: [["Search"]],
					},
					followUps: ["Compare this month to last month."],
				}}
			/>,
		);

		expect(screen.getByText("Business Overview")).toBeInTheDocument();
		expect(screen.getByText("SELECT * FROM demo_business;")).toBeInTheDocument();
		expect(screen.getByText("Compare this month to last month.")).toBeInTheDocument();
	});
});
