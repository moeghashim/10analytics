import { loadSemanticCatalog } from "@10analytics/core";

export async function GET() {
	return Response.json(await loadSemanticCatalog());
}
