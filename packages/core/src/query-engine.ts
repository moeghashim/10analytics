import { loadDatasetRows } from "./csv.js";
import { DEMO_DATASET_ID, PIPE_DEFINITIONS } from "./demo-data.js";
import type { AnalyticsResult, ChartDatum, DemoRow, MetricCard, PipeId, RunTinybirdQueryInput } from "./types.js";

function formatCurrency(value: number): string {
	return new Intl.NumberFormat("en-US", {
		style: "currency",
		currency: "USD",
		maximumFractionDigits: 0,
	}).format(value);
}

function formatPercent(value: number): string {
	return `${value >= 0 ? "+" : ""}${value.toFixed(1)}%`;
}

function formatInteger(value: number): string {
	return new Intl.NumberFormat("en-US").format(value);
}

function sum(values: number[]): number {
	return values.reduce((total, value) => total + value, 0);
}

function getPipeDefinition(pipeId: PipeId) {
	return PIPE_DEFINITIONS.find((pipe) => pipe.id === pipeId);
}

function groupByMonth(rows: DemoRow[]): ChartDatum[] {
	const revenueByMonth = new Map<string, number>();
	for (const row of rows) {
		revenueByMonth.set(row.month, (revenueByMonth.get(row.month) ?? 0) + row.revenue);
	}
	return [...revenueByMonth.entries()]
		.sort(([left], [right]) => left.localeCompare(right))
		.map(([label, value]) => ({ label, value }));
}

function classifyPipe(question: string): PipeId | undefined {
	const normalizedQuestion = question.toLowerCase();
	if (normalizedQuestion.includes("how is my business doing") || normalizedQuestion.includes("overview")) {
		return "business_overview";
	}
	if (
		normalizedQuestion.includes("trend") ||
		normalizedQuestion.includes("over time") ||
		normalizedQuestion.includes("revenue")
	) {
		return "revenue_trend";
	}
	if (
		normalizedQuestion.includes("top") ||
		normalizedQuestion.includes("best") ||
		normalizedQuestion.includes("segment") ||
		normalizedQuestion.includes("channel")
	) {
		return "top_segments";
	}
	if (
		normalizedQuestion.includes("compare") ||
		normalizedQuestion.includes("versus") ||
		normalizedQuestion.includes(" vs ") ||
		normalizedQuestion.includes("month to month")
	) {
		return "period_comparison";
	}
	if (
		normalizedQuestion.includes("anomaly") ||
		normalizedQuestion.includes("unusual") ||
		normalizedQuestion.includes("spike") ||
		normalizedQuestion.includes("drop")
	) {
		return "anomaly_watch";
	}
	return undefined;
}

function buildMetricCard(label: string, value: string, change?: string): MetricCard {
	return {
		label,
		value,
		change,
		tone: change?.startsWith("-") ? "negative" : change ? "positive" : "neutral",
	};
}

function buildClarification(datasetId: string, datasetName: string, question: string): AnalyticsResult {
	return {
		status: "needs-clarification",
		datasetId,
		datasetName,
		question,
		summary: "I can help with overview, trends, top segments, month-over-month comparisons, or anomaly questions.",
		metrics: [],
		followUps: ["How is my business doing?", "Show me revenue trend over time.", "Compare this month to last month."],
	};
}

function buildOverview(rows: DemoRow[], datasetId: string, datasetName: string, question: string): AnalyticsResult {
	const trend = groupByMonth(rows);
	const latest = trend.at(-1) ?? { label: "", value: 0 };
	const previous = trend.at(-2) ?? { label: "", value: 0 };
	const latestRows = rows.filter((row) => row.month === latest.label);
	const change = previous.value === 0 ? 0 : ((latest.value - previous.value) / previous.value) * 100;
	const totalOrders = sum(latestRows.map((row) => row.orders));
	const totalCustomers = sum(latestRows.map((row) => row.customers));
	const totalAdSpend = sum(latestRows.map((row) => row.adSpend));
	const roas = totalAdSpend === 0 ? 0 : latest.value / totalAdSpend;

	return {
		status: "success",
		datasetId,
		datasetName,
		question,
		pipeId: "business_overview",
		pipeTitle: getPipeDefinition("business_overview")?.title,
		pipeDescription: getPipeDefinition("business_overview")?.description,
		sql: "SELECT month, SUM(revenue) AS revenue, SUM(orders) AS orders, SUM(customers) AS customers FROM demo_business GROUP BY month ORDER BY month;",
		summary: `${datasetName} generated ${formatCurrency(latest.value)} in ${latest.label}, ${formatPercent(change)} versus ${previous.label}. Orders reached ${formatInteger(totalOrders)} and ROAS was ${roas.toFixed(2)}x.`,
		metrics: [
			buildMetricCard("Revenue", formatCurrency(latest.value), formatPercent(change)),
			buildMetricCard("Orders", formatInteger(totalOrders)),
			buildMetricCard("Customers", formatInteger(totalCustomers)),
			buildMetricCard("ROAS", `${roas.toFixed(2)}x`),
		],
		chart: {
			kind: "line",
			title: "Monthly revenue",
			xLabel: "Month",
			yLabel: "Revenue",
			data: trend,
		},
		table: {
			title: "Latest month channel mix",
			columns: ["Channel", "Revenue", "Orders"],
			rows: latestRows.map((row) => [row.channel, formatCurrency(row.revenue), row.orders]),
		},
		followUps: [
			"Which segment is driving the most revenue?",
			"Compare this month to last month.",
			"Did anything unusual happen recently?",
		],
	};
}

function buildRevenueTrend(rows: DemoRow[], datasetId: string, datasetName: string, question: string): AnalyticsResult {
	const trend = groupByMonth(rows);
	const start = trend[0]?.value ?? 0;
	const end = trend.at(-1)?.value ?? 0;
	const growth = start === 0 ? 0 : ((end - start) / start) * 100;

	return {
		status: "success",
		datasetId,
		datasetName,
		question,
		pipeId: "revenue_trend",
		pipeTitle: getPipeDefinition("revenue_trend")?.title,
		pipeDescription: getPipeDefinition("revenue_trend")?.description,
		sql: "SELECT month, SUM(revenue) AS revenue FROM demo_business GROUP BY month ORDER BY month;",
		summary: `Revenue climbed from ${formatCurrency(start)} to ${formatCurrency(end)} across the reporting window, a ${growth.toFixed(1)}% increase overall.`,
		metrics: [
			buildMetricCard("Start", formatCurrency(start)),
			buildMetricCard("Latest", formatCurrency(end), formatPercent(growth)),
			buildMetricCard("Months tracked", String(trend.length)),
		],
		chart: {
			kind: "line",
			title: "Revenue trend",
			xLabel: "Month",
			yLabel: "Revenue",
			data: trend,
		},
		table: {
			title: "Revenue by month",
			columns: ["Month", "Revenue"],
			rows: trend.map((point) => [point.label, formatCurrency(point.value)]),
		},
		followUps: ["Which segment is driving the most revenue?", "Compare this month to last month."],
	};
}

function buildTopSegments(rows: DemoRow[], datasetId: string, datasetName: string, question: string): AnalyticsResult {
	const groupKey = question.toLowerCase().includes("channel") ? "channel" : "segment";
	const totals = new Map<string, number>();
	for (const row of rows) {
		const key = groupKey === "channel" ? row.channel : row.segment;
		totals.set(key, (totals.get(key) ?? 0) + row.revenue);
	}
	const sorted = [...totals.entries()]
		.map(([label, value]) => ({ label, value }))
		.sort((left, right) => right.value - left.value);
	const leader = sorted[0];

	return {
		status: "success",
		datasetId,
		datasetName,
		question,
		pipeId: "top_segments",
		pipeTitle: getPipeDefinition("top_segments")?.title,
		pipeDescription: getPipeDefinition("top_segments")?.description,
		sql: `SELECT ${groupKey}, SUM(revenue) AS revenue FROM demo_business GROUP BY ${groupKey} ORDER BY revenue DESC;`,
		summary: `${leader.label} is leading ${groupKey === "channel" ? "channels" : "segments"} with ${formatCurrency(leader.value)} in revenue across the full period.`,
		metrics: [buildMetricCard("Leader", leader.label), buildMetricCard("Revenue", formatCurrency(leader.value))],
		chart: {
			kind: "bar",
			title: `${groupKey === "channel" ? "Channel" : "Segment"} revenue`,
			xLabel: groupKey === "channel" ? "Channel" : "Segment",
			yLabel: "Revenue",
			data: sorted.map(({ label, value }) => ({ label, value })),
		},
		table: {
			title: `${groupKey === "channel" ? "Channels" : "Segments"} ranked by revenue`,
			columns: [groupKey === "channel" ? "Channel" : "Segment", "Revenue"],
			rows: sorted.map(({ label, value }) => [label, formatCurrency(value)]),
		},
		followUps: ["Show me revenue trend over time.", "Compare this month to last month."],
	};
}

function buildPeriodComparison(
	rows: DemoRow[],
	datasetId: string,
	datasetName: string,
	question: string,
): AnalyticsResult {
	const months = [...new Set(rows.map((row) => row.month))].sort();
	const latest = months.at(-1) ?? "";
	const previous = months.at(-2) ?? "";
	const latestRows = rows.filter((row) => row.month === latest);
	const previousRows = rows.filter((row) => row.month === previous);
	const latestRevenue = sum(latestRows.map((row) => row.revenue));
	const previousRevenue = sum(previousRows.map((row) => row.revenue));
	const latestOrders = sum(latestRows.map((row) => row.orders));
	const previousOrders = sum(previousRows.map((row) => row.orders));
	const revenueChange = previousRevenue === 0 ? 0 : ((latestRevenue - previousRevenue) / previousRevenue) * 100;
	const orderChange = previousOrders === 0 ? 0 : ((latestOrders - previousOrders) / previousOrders) * 100;

	return {
		status: "success",
		datasetId,
		datasetName,
		question,
		pipeId: "period_comparison",
		pipeTitle: getPipeDefinition("period_comparison")?.title,
		pipeDescription: getPipeDefinition("period_comparison")?.description,
		sql: `SELECT month, SUM(revenue) AS revenue, SUM(orders) AS orders FROM demo_business WHERE month IN ('${previous}', '${latest}') GROUP BY month ORDER BY month;`,
		summary: `${latest} outperformed ${previous} with revenue up ${formatPercent(revenueChange)} and orders up ${formatPercent(orderChange)}.`,
		metrics: [
			buildMetricCard(`${latest} revenue`, formatCurrency(latestRevenue), formatPercent(revenueChange)),
			buildMetricCard(`${latest} orders`, formatInteger(latestOrders), formatPercent(orderChange)),
		],
		table: {
			title: "Month-over-month comparison",
			columns: ["Month", "Revenue", "Orders"],
			rows: [
				[previous, formatCurrency(previousRevenue), previousOrders],
				[latest, formatCurrency(latestRevenue), latestOrders],
			],
		},
		followUps: ["How is my business doing?", "Did anything unusual happen recently?"],
	};
}

function buildAnomalyWatch(rows: DemoRow[], datasetId: string, datasetName: string, question: string): AnalyticsResult {
	const months = [...new Set(rows.map((row) => row.month))].sort();
	const comparisons: Array<{ label: string; change: number; current: number; previous: number }> = [];

	for (const channel of [...new Set(rows.map((row) => row.channel))]) {
		const monthTotals = months.map((month) => {
			const total = sum(
				rows.filter((row) => row.month === month && row.channel === channel).map((row) => row.revenue),
			);
			return { month, total };
		});
		for (let index = 1; index < monthTotals.length; index += 1) {
			const previous = monthTotals[index - 1];
			const current = monthTotals[index];
			const change = previous.total === 0 ? 0 : ((current.total - previous.total) / previous.total) * 100;
			comparisons.push({
				label: `${channel} revenue ${previous.month} -> ${current.month}`,
				change,
				current: current.total,
				previous: previous.total,
			});
		}
	}

	comparisons.sort((left, right) => Math.abs(right.change) - Math.abs(left.change));
	const anomaly = comparisons[0];

	return {
		status: "success",
		datasetId,
		datasetName,
		question,
		pipeId: "anomaly_watch",
		pipeTitle: getPipeDefinition("anomaly_watch")?.title,
		pipeDescription: getPipeDefinition("anomaly_watch")?.description,
		sql: "SELECT month, channel, SUM(revenue) AS revenue FROM demo_business GROUP BY month, channel ORDER BY month, revenue DESC;",
		summary: `The sharpest recent shift was ${anomaly.label}, moving ${formatPercent(anomaly.change)} from ${formatCurrency(anomaly.previous)} to ${formatCurrency(anomaly.current)}.`,
		metrics: [buildMetricCard("Largest change", anomaly.label, formatPercent(anomaly.change))],
		table: {
			title: "Largest recent movements",
			columns: ["Signal", "Change"],
			rows: comparisons.slice(0, 4).map((entry) => [entry.label, formatPercent(entry.change)]),
		},
		followUps: ["Compare this month to last month.", "Which segment is driving the most revenue?"],
	};
}

export async function runTinybirdQuery(input: RunTinybirdQueryInput): Promise<AnalyticsResult> {
	const datasetId = input.datasetId ?? DEMO_DATASET_ID;
	const { meta, rows } = await loadDatasetRows(datasetId);
	const pipeId = classifyPipe(input.question);

	if (!pipeId) {
		return buildClarification(meta.id, meta.name, input.question);
	}

	switch (pipeId) {
		case "business_overview":
			return buildOverview(rows, meta.id, meta.name, input.question);
		case "revenue_trend":
			return buildRevenueTrend(rows, meta.id, meta.name, input.question);
		case "top_segments":
			return buildTopSegments(rows, meta.id, meta.name, input.question);
		case "period_comparison":
			return buildPeriodComparison(rows, meta.id, meta.name, input.question);
		case "anomaly_watch":
			return buildAnomalyWatch(rows, meta.id, meta.name, input.question);
		default:
			return buildClarification(meta.id, meta.name, input.question);
	}
}
