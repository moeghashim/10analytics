import { generateAnalyticsAnswer } from "./answer.js";
import type { EvalCase, EvalCaseResult, EvalReport } from "./types.js";

const EVAL_CASES: EvalCase[] = [
	{
		name: "overview route",
		question: "How is my business doing?",
		expectedPipe: "business_overview",
		expectedStatus: "success",
	},
	{
		name: "trend route",
		question: "Show me revenue trend over time.",
		expectedPipe: "revenue_trend",
		expectedStatus: "success",
	},
	{
		name: "clarification fallback",
		question: "Can you help?",
		expectedStatus: "needs-clarification",
	},
];

export async function runEvalSuite(): Promise<EvalReport> {
	const results: EvalCaseResult[] = [];

	for (const evalCase of EVAL_CASES) {
		const answer = await generateAnalyticsAnswer({ question: evalCase.question });
		const passed =
			answer.artifact.status === evalCase.expectedStatus &&
			(evalCase.expectedPipe === undefined || answer.artifact.pipeId === evalCase.expectedPipe);
		results.push({
			name: evalCase.name,
			passed,
			expectedPipe: evalCase.expectedPipe,
			actualPipe: answer.artifact.pipeId,
			expectedStatus: evalCase.expectedStatus,
			actualStatus: answer.artifact.status,
		});
	}

	return {
		passed: results.every((result) => result.passed),
		results,
	};
}
