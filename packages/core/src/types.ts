export type PipeId = "business_overview" | "revenue_trend" | "top_segments" | "period_comparison" | "anomaly_watch";

export interface DatasetRecord {
	id: string;
	name: string;
	description: string;
	source: "demo" | "upload";
	rowCount: number;
	columns: string[];
}

export interface TinybirdPipeDefinition {
	id: PipeId;
	title: string;
	description: string;
	intents: string[];
}

export interface SemanticCatalog {
	datasets: DatasetRecord[];
	metrics: string[];
	dimensions: string[];
	starterPrompts: string[];
	pipes: TinybirdPipeDefinition[];
}

export interface DemoRow {
	date: string;
	month: string;
	segment: string;
	channel: string;
	revenue: number;
	orders: number;
	customers: number;
	refunds: number;
	adSpend: number;
}

export interface MetricCard {
	label: string;
	value: string;
	change?: string;
	tone: "positive" | "neutral" | "negative";
}

export interface ChartDatum {
	label: string;
	value: number;
}

export interface ChartSpec {
	kind: "line" | "bar";
	title: string;
	xLabel: string;
	yLabel: string;
	data: ChartDatum[];
}

export interface TableSpec {
	title: string;
	columns: string[];
	rows: Array<Array<string | number>>;
}

export interface AnalyticsResult {
	status: "success" | "needs-clarification" | "error";
	datasetId: string;
	datasetName: string;
	question: string;
	pipeId?: PipeId;
	pipeTitle?: string;
	pipeDescription?: string;
	sql?: string;
	summary: string;
	metrics: MetricCard[];
	chart?: ChartSpec;
	table?: TableSpec;
	followUps: string[];
}

export interface RunTinybirdQueryInput {
	question: string;
	datasetId?: string;
}

export interface AnalyticsAnswer {
	artifact: AnalyticsResult;
	narrative: string;
}

export interface AnswerChunk {
	type: "text-delta" | "done";
	value?: string;
}

export interface EvalCase {
	name: string;
	question: string;
	expectedPipe?: PipeId;
	expectedStatus: AnalyticsResult["status"];
}

export interface EvalCaseResult {
	name: string;
	passed: boolean;
	expectedPipe?: PipeId;
	actualPipe?: PipeId;
	expectedStatus: AnalyticsResult["status"];
	actualStatus: AnalyticsResult["status"];
}

export interface EvalReport {
	passed: boolean;
	results: EvalCaseResult[];
}
