import { listDatasets } from "./csv.js";
import { DEMO_DATASET, PIPE_DEFINITIONS, STARTER_PROMPTS } from "./demo-data.js";
import type { SemanticCatalog } from "./types.js";

const METRICS = ["revenue", "orders", "customers", "refunds", "adSpend", "roas"];
const DIMENSIONS = ["month", "segment", "channel"];

export async function loadSemanticCatalog(): Promise<SemanticCatalog> {
	const datasets = await listDatasets();
	return {
		datasets: datasets.length > 0 ? datasets : [DEMO_DATASET],
		metrics: METRICS,
		dimensions: DIMENSIONS,
		starterPrompts: STARTER_PROMPTS,
		pipes: PIPE_DEFINITIONS,
	};
}
