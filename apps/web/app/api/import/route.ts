import { ingestCsv, loadSemanticCatalog } from "@10analytics/core";

export async function POST(request: Request) {
	const formData = await request.formData();
	const file = formData.get("file");
	const name = formData.get("name");

	if (!(file instanceof File)) {
		return Response.json({ error: "File upload is required." }, { status: 400 });
	}

	const dataset = await ingestCsv({
		name: typeof name === "string" && name.length > 0 ? name : file.name.replace(/\.csv$/i, ""),
		content: await file.text(),
	});
	const catalog = await loadSemanticCatalog();

	return Response.json({ dataset, catalog });
}
