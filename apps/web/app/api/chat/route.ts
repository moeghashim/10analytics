import { generateAnalyticsAnswer } from "@10analytics/core";
import { createUIMessageStream, createUIMessageStreamResponse } from "ai";

import type { AnalyticsUIMessage } from "../../../lib/chat-types";
import { getMessageText } from "../../../lib/chat-types";

interface ChatRequestBody {
	messages: AnalyticsUIMessage[];
	datasetId?: string;
}

function getLatestQuestion(messages: AnalyticsUIMessage[]): string {
	const latestUserMessage = [...messages].reverse().find((message) => message.role === "user");
	return latestUserMessage ? getMessageText(latestUserMessage) : "";
}

function delay(ms: number): Promise<void> {
	return new Promise((resolve) => {
		setTimeout(resolve, ms);
	});
}

export async function POST(request: Request) {
	const body = (await request.json()) as ChatRequestBody;
	const question = getLatestQuestion(body.messages);
	const answer = await generateAnalyticsAnswer({
		question,
		datasetId: body.datasetId,
	});

	const stream = createUIMessageStream<AnalyticsUIMessage>({
		execute: async ({ writer }) => {
			writer.write({
				type: "data-analytics",
				id: `analytics-${Date.now()}`,
				data: answer.artifact,
			});

			const textId = `text-${Date.now()}`;
			writer.write({ type: "text-start", id: textId });
			for (const token of answer.narrative.split(" ")) {
				writer.write({ type: "text-delta", id: textId, delta: `${token} ` });
				await delay(3);
			}
			writer.write({ type: "text-end", id: textId });
		},
	});

	return createUIMessageStreamResponse({ stream });
}
