#!/usr/bin/env node

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { ingestCsv, loadSemanticCatalog, runEvalSuite } from "@10analytics/core";

interface CliIo {
	log: (line: string) => void;
	error: (line: string) => void;
	cwd: string;
}

function printUsage(io: CliIo): number {
	io.log(`analytics init-tinybird
analytics dev
analytics import-csv <file> --name <dataset>
analytics schema sync
analytics eval run
analytics deploy <staging|live> [--dry-run]
`);
	return 0;
}

function getFlag(args: string[], flag: string): string | undefined {
	const index = args.indexOf(flag);
	if (index === -1) {
		return undefined;
	}
	return args[index + 1];
}

async function handleImportCsv(args: string[], io: CliIo): Promise<number> {
	const filePath = args[0];
	const datasetName = getFlag(args, "--name") ?? path.basename(filePath, path.extname(filePath));
	if (!filePath) {
		io.error("import-csv requires a file path.");
		return 1;
	}

	const content = await readFile(path.resolve(io.cwd, filePath), "utf8");
	const dataset = await ingestCsv({ name: datasetName, content });
	io.log(`Imported ${dataset.name} as ${dataset.id} with ${dataset.rowCount} rows.`);
	return 0;
}

async function handleSchemaSync(io: CliIo): Promise<number> {
	const catalog = await loadSemanticCatalog();
	const outputPath = path.resolve(io.cwd, "tinybird", "catalog.generated.json");
	await mkdir(path.dirname(outputPath), { recursive: true });
	await writeFile(outputPath, JSON.stringify(catalog, null, 2));
	io.log(`Wrote semantic catalog to ${outputPath}.`);
	return 0;
}

async function handleEvalRun(io: CliIo): Promise<number> {
	const report = await runEvalSuite();
	for (const result of report.results) {
		io.log(`${result.passed ? "PASS" : "FAIL"} ${result.name}`);
	}
	return report.passed ? 0 : 1;
}

async function handleDeploy(args: string[], io: CliIo): Promise<number> {
	const environment = args[0];
	if (environment !== "staging" && environment !== "live") {
		io.error("deploy requires a target environment: staging or live.");
		return 1;
	}

	const dryRun = !args.includes("--execute");
	const command = `tb deploy --workspace ${environment}`;
	io.log(`${dryRun ? "Dry run" : "Execute"}: ${command}`);
	return 0;
}

async function handleDev(io: CliIo): Promise<number> {
	io.log("Run `npm run dev` at the repo root for the web app.");
	io.log("Run `npx analytics schema sync` after editing Tinybird resources.");
	return 0;
}

async function handleInitTinybird(io: CliIo): Promise<number> {
	io.log("Tinybird resources live in ./tinybird.");
	io.log("Expected env vars: TINYBIRD_API_URL, TINYBIRD_TOKEN, TINYBIRD_WORKSPACE.");
	return 0;
}

export async function runCli(args: string[], io: CliIo): Promise<number> {
	const [command, subcommand, ...rest] = args;

	if (!command || command === "--help" || command === "help") {
		return printUsage(io);
	}

	if (command === "init-tinybird") {
		return handleInitTinybird(io);
	}
	if (command === "dev") {
		return handleDev(io);
	}
	if (command === "import-csv") {
		return handleImportCsv([subcommand ?? "", ...rest], io);
	}
	if (command === "schema" && subcommand === "sync") {
		return handleSchemaSync(io);
	}
	if (command === "eval" && subcommand === "run") {
		return handleEvalRun(io);
	}
	if (command === "deploy") {
		return handleDeploy([subcommand ?? "", ...rest], io);
	}

	io.error(`Unknown command: ${[command, subcommand].filter(Boolean).join(" ")}`);
	return 1;
}

const isDirectExecution = process.argv[1] ? path.resolve(process.argv[1]) === fileURLToPath(import.meta.url) : false;

if (isDirectExecution) {
	const exitCode = await runCli(process.argv.slice(2), {
		log: (line) => console.log(line),
		error: (line) => console.error(line),
		cwd: process.cwd(),
	});
	process.exitCode = exitCode;
}
