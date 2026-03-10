import { runTinybirdQuery } from "./query-engine.js";
import type { AnalyticsAnswer, AnswerChunk, RunTinybirdQueryInput } from "./types.js";

function* chunkNarrative(narrative: string): Generator<AnswerChunk> {
	for (const word of narrative.split(" ")) {
		yield { type: "text-delta", value: `${word} ` };
	}
	yield { type: "done" };
}

export async function generateAnalyticsAnswer(input: RunTinybirdQueryInput): Promise<AnalyticsAnswer> {
	const artifact = await runTinybirdQuery(input);
	return {
		artifact,
		narrative: artifact.summary,
	};
}

export async function* answerAnalyticsQuestion(input: RunTinybirdQueryInput): AsyncIterable<AnswerChunk> {
	const answer = await generateAnalyticsAnswer(input);
	for (const chunk of chunkNarrative(answer.narrative)) {
		yield chunk;
	}
}
