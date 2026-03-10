import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import { runCli } from "../src/index.js";

function createIo(cwd: string) {
	const logs: string[] = [];
	const errors: string[] = [];
	return {
		io: {
			log: (line: string) => logs.push(line),
			error: (line: string) => errors.push(line),
			cwd,
		},
		logs,
		errors,
	};
}

test("schema sync writes the generated catalog file", async () => {
	const tempDirectory = await mkdtemp(path.join(os.tmpdir(), "analytics-cli-"));
	process.env.ANALYTICS_PROJECT_ROOT = tempDirectory;

	try {
		await writeFile(
			path.join(tempDirectory, "package.json"),
			JSON.stringify({ name: "10analytics", private: true }, null, 2),
		);
		await mkdir(path.join(tempDirectory, "tinybird"), { recursive: true });
		const { io } = createIo(tempDirectory);
		const exitCode = await runCli(["schema", "sync"], io);
		assert.equal(exitCode, 0);

		const catalog = await readFile(path.join(tempDirectory, "tinybird", "catalog.generated.json"), "utf8");
		assert.match(catalog, /"starterPrompts"/);
	} finally {
		delete process.env.ANALYTICS_PROJECT_ROOT;
		await rm(tempDirectory, { recursive: true, force: true });
	}
});

test("eval run reports passing checks", async () => {
	const { io, logs } = createIo(process.cwd());
	const exitCode = await runCli(["eval", "run"], io);
	assert.equal(exitCode, 0);
	assert.ok(logs.some((line) => line.startsWith("PASS")));
});

test("deploy defaults to a dry run", async () => {
	const { io, logs } = createIo(process.cwd());
	const exitCode = await runCli(["deploy", "staging"], io);
	assert.equal(exitCode, 0);
	assert.ok(logs.some((line) => line.includes("Dry run")));
});
