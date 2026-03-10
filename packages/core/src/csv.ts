import { existsSync, readFileSync } from "node:fs";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { DEMO_DATASET, DEMO_DATASET_ID, DEMO_ROWS } from "./demo-data.js";
import type { DatasetRecord, DemoRow } from "./types.js";

interface StoredDataset {
	meta: DatasetRecord;
	rows: DemoRow[];
}

interface IngestCsvInput {
	name: string;
	content: string;
}

const NUMERIC_COLUMNS = new Set(["revenue", "orders", "customers", "refunds", "adSpend"]);
const PROJECT_NAME = "10analytics";

function slugify(value: string): string {
	return value
		.toLowerCase()
		.trim()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-|-$/g, "");
}

function parseValue(column: string, value: string): number | string {
	if (NUMERIC_COLUMNS.has(column)) {
		return Number(value);
	}
	return value;
}

function parseCsv(content: string): DemoRow[] {
	const [headerLine, ...lines] = content.trim().split(/\r?\n/);
	const headers = headerLine.split(",").map((header) => header.trim());
	return lines
		.filter((line) => line.trim().length > 0)
		.map((line) => {
			const values = line.split(",").map((value) => value.trim());
			const record = Object.fromEntries(
				headers.map((header, index) => [header, parseValue(header, values[index] ?? "")]),
			);
			return {
				date: String(record.date),
				month: String(record.month),
				segment: String(record.segment),
				channel: String(record.channel),
				revenue: Number(record.revenue),
				orders: Number(record.orders),
				customers: Number(record.customers),
				refunds: Number(record.refunds),
				adSpend: Number(record.adSpend),
			};
		});
}

function readManifest(filePath: string): { name?: string } {
	return JSON.parse(readFileSync(filePath, "utf8")) as { name?: string };
}

function resolveProjectRoot(): string {
	const configured = process.env.ANALYTICS_PROJECT_ROOT;
	if (configured) {
		return configured;
	}

	let currentDirectory = process.cwd();
	while (true) {
		const manifestPath = path.join(currentDirectory, "package.json");
		if (existsSync(manifestPath)) {
			try {
				const manifest = readManifest(manifestPath);
				if (manifest.name === PROJECT_NAME) {
					return currentDirectory;
				}
			} catch {
				// Ignore parse failures while walking upward.
			}
		}

		const parentDirectory = path.dirname(currentDirectory);
		if (parentDirectory === currentDirectory) {
			return process.cwd();
		}
		currentDirectory = parentDirectory;
	}
}

async function getDatasetsDirectory(): Promise<string> {
	const directory = path.join(resolveProjectRoot(), ".runtime", "datasets");
	await mkdir(directory, { recursive: true });
	return directory;
}

async function readStoredDataset(filePath: string): Promise<StoredDataset> {
	const json = await readFile(filePath, "utf8");
	return JSON.parse(json) as StoredDataset;
}

export async function ingestCsv(input: IngestCsvInput): Promise<DatasetRecord> {
	const rows = parseCsv(input.content);
	if (rows.length === 0) {
		throw new Error("CSV import requires at least one data row.");
	}

	const id = slugify(input.name);
	const meta: DatasetRecord = {
		id,
		name: input.name,
		description: `Imported CSV dataset: ${input.name}`,
		source: "upload",
		rowCount: rows.length,
		columns: Object.keys(rows[0]),
	};
	const storedDataset: StoredDataset = { meta, rows };
	const datasetsDirectory = await getDatasetsDirectory();
	await writeFile(path.join(datasetsDirectory, `${id}.json`), JSON.stringify(storedDataset, null, 2));
	return meta;
}

export async function listDatasets(): Promise<DatasetRecord[]> {
	const datasetsDirectory = await getDatasetsDirectory();
	const files = await readdir(datasetsDirectory);
	const importedDatasets = await Promise.all(
		files
			.filter((file) => file.endsWith(".json"))
			.map(async (file) => {
				const dataset = await readStoredDataset(path.join(datasetsDirectory, file));
				return dataset.meta;
			}),
	);
	return [DEMO_DATASET, ...importedDatasets];
}

export async function loadDatasetRows(
	datasetId: string = DEMO_DATASET_ID,
): Promise<{ meta: DatasetRecord; rows: DemoRow[] }> {
	if (datasetId === DEMO_DATASET_ID) {
		return { meta: DEMO_DATASET, rows: DEMO_ROWS };
	}

	const filePath = path.join(await getDatasetsDirectory(), `${datasetId}.json`);
	const storedDataset = await readStoredDataset(filePath);
	return storedDataset;
}
