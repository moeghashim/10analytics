import { loadSemanticCatalog } from "@10analytics/core";

import { AnalyticsWorkspace } from "../components/analytics-workspace";

export default async function Page() {
	const catalog = await loadSemanticCatalog();
	return <AnalyticsWorkspace initialCatalog={catalog} />;
}
