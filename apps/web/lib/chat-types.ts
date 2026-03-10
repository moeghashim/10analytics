import type { UIMessage } from "ai";
import { z } from "zod";

export const analyticsDataSchema = z.object({
	status: z.enum(["success", "needs-clarification", "error"]),
	datasetId: z.string(),
	datasetName: z.string(),
	question: z.string(),
	pipeId: z.string().optional(),
	pipeTitle: z.string().optional(),
	pipeDescription: z.string().optional(),
	sql: z.string().optional(),
	summary: z.string(),
	metrics: z.array(
		z.object({
			label: z.string(),
			value: z.string(),
			change: z.string().optional(),
			tone: z.enum(["positive", "neutral", "negative"]),
		}),
	),
	chart: z
		.object({
			kind: z.enum(["line", "bar"]),
			title: z.string(),
			xLabel: z.string(),
			yLabel: z.string(),
			data: z.array(
				z.object({
					label: z.string(),
					value: z.number(),
				}),
			),
		})
		.optional(),
	table: z
		.object({
			title: z.string(),
			columns: z.array(z.string()),
			rows: z.array(z.array(z.union([z.string(), z.number()]))),
		})
		.optional(),
	followUps: z.array(z.string()),
});

export const analyticsDataPartSchemas = {
	analytics: analyticsDataSchema,
};

export type AnalyticsStreamData = z.infer<typeof analyticsDataSchema>;
export type AnalyticsUIMessage = UIMessage<never, { analytics: AnalyticsStreamData }>;

export function getMessageText(message: AnalyticsUIMessage): string {
	return message.parts
		.filter((part) => part.type === "text")
		.map((part) => part.text)
		.join("");
}

export function getAnalyticsData(message: AnalyticsUIMessage): AnalyticsStreamData | undefined {
	for (const part of message.parts) {
		if (part.type === "data-analytics") {
			return part.data;
		}
	}
	return undefined;
}
