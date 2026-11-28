import { spawn } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';

const EXCLUDED_DIRS = new Set(['bin', 'obj', 'node_modules', '.git', '.vs', '.vscode', '.idea']);
const MAX_PROJECT_SEARCH_DEPTH = 8;
const RUNNABLE_SDKS = ['Microsoft.NET.Sdk.Web', 'Microsoft.NET.Sdk.Worker'];

/**
 * Recursively scans the workspace folder for `.csproj` files that describe a
 * runnable application: either an `Exe` output type, or a project that uses the
 * ASP.NET Core (`Microsoft.NET.Sdk.Web`) or Worker (`Microsoft.NET.Sdk.Worker`)
 * SDK. Results are sorted for stable ordering.
 */
export async function findRunnableProjects(folder: vscode.WorkspaceFolder | undefined): Promise<string[]> {
	const root = folder?.uri.fsPath ?? vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
	if (!root) {
		return [];
	}
	const projects: string[] = [];
	collectCsproj(root, 0, projects);
	return projects.filter(isRunnable).sort();
}

function collectCsproj(dir: string, depth: number, out: string[]): void {
	if (depth > MAX_PROJECT_SEARCH_DEPTH) {
		return;
	}
	let entries: fs.Dirent[];
	try {
		entries = fs.readdirSync(dir, { withFileTypes: true });
	} catch {
		return;
	}
	for (const entry of entries) {
		if (entry.isFile() && entry.name.toLowerCase().endsWith('.csproj')) {
			out.push(path.join(dir, entry.name));
		} else if (entry.isDirectory() && !EXCLUDED_DIRS.has(entry.name) && !entry.name.startsWith('.')) {
			collectCsproj(path.join(dir, entry.name), depth + 1, out);
		}
	}
}

function isRunnable(projectPath: string): boolean {
	let text: string;
	try {
		text = fs.readFileSync(projectPath, 'utf8');
	} catch {
		return false;
	}
	const outputType = text.match(/<OutputType\s*>([^<]+)<\/OutputType>/i);
	if (outputType && outputType[1].trim().toLowerCase() === 'exe') {
		return true;
	}
	const sdk = text.match(/<Project[^>]*\sSdk\s*=\s*["']([^"']+)["']/i);
	if (sdk) {
		const sdkValue = sdk[1].trim();
		return RUNNABLE_SDKS.some((known) => sdkValue.includes(known));
	}
	return false;
}

/**
 * Builds the project (unless `build` is false) and returns the absolute path to
 * the resulting `.dll`. The path is taken from the `dotnet build` output when
 * available, falling back to a path computed from the project's
 * `<TargetFramework>` and `<AssemblyName>`.
 */
export async function resolveAssemblyPath(projectPath: string, output: vscode.OutputChannel, build: boolean): Promise<string> {
	let dllPath: string | undefined;
	if (build) {
		const buildOutput = await runDotnetBuild(projectPath, output);
		dllPath = parseAssemblyPath(buildOutput);
	}
	if (!dllPath) {
		dllPath = computeAssemblyPath(projectPath);
	}
	if (!dllPath) {
		throw new Error(`Could not determine the assembly path for ${projectPath}.`);
	}
	return dllPath;
}

async function runDotnetBuild(projectPath: string, output: vscode.OutputChannel): Promise<string> {
	output.appendLine(`Running: dotnet build "${projectPath}"`);
	output.show();
	return new Promise<string>((resolve, reject) => {
		const child = spawn('dotnet', ['build', projectPath, '--nologo'], {
			cwd: path.dirname(projectPath),
			env: process.env
		});
		let captured = '';
		child.stdout.on('data', (chunk: Buffer) => {
			output.append(chunk.toString());
			captured += chunk.toString();
		});
		child.stderr.on('data', (chunk: Buffer) => {
			output.append(chunk.toString());
			captured += chunk.toString();
		});
		child.on('error', (error) => reject(new Error(`Failed to start 'dotnet build': ${error.message}`)));
		child.on('close', (code) => {
			if (code === 0) {
				output.appendLine('Build succeeded.');
				resolve(captured);
			} else {
				reject(new Error(`'dotnet build' failed with exit code ${code}. See the "Semafour .NET Debug" output channel.`));
			}
		});
	});
}

/**
 * Finds the last `-> <path>.dll` line in `dotnet build` output, which reports
 * the location of the built assembly.
 */
function parseAssemblyPath(buildOutput: string): string | undefined {
	const lines = buildOutput.split(/\r?\n/);
	for (let i = lines.length - 1; i >= 0; i--) {
		const match = lines[i].match(/->\s*(\S+\.dll)\s*$/);
		if (match) {
			return match[1];
		}
	}
	return undefined;
}

function computeAssemblyPath(projectPath: string): string | undefined {
	const targetFramework = readTargetFramework(projectPath);
	if (!targetFramework) {
		return undefined;
	}
	const assemblyName = readAssemblyName(projectPath)
		?? path.basename(projectPath, path.extname(projectPath));
	return path.join(path.dirname(projectPath), 'bin', 'Debug', targetFramework, `${assemblyName}.dll`);
}

function readTargetFramework(projectPath: string): string | undefined {
	let text: string;
	try {
		text = fs.readFileSync(projectPath, 'utf8');
	} catch {
		return undefined;
	}
	const single = text.match(/<TargetFramework\s*>([^<]+)<\/TargetFramework>/i);
	if (single) {
		return single[1].trim();
	}
	const multi = text.match(/<TargetFrameworks\s*>([^<]+)<\/TargetFrameworks>/i);
	if (multi) {
		const first = multi[1].split(';')[0]?.trim();
		return first || undefined;
	}
	return undefined;
}

function readAssemblyName(projectPath: string): string | undefined {
	try {
		const text = fs.readFileSync(projectPath, 'utf8');
		const match = text.match(/<AssemblyName\s*>([^<]+)<\/AssemblyName>/i);
		return match ? match[1].trim() : undefined;
	} catch {
		return undefined;
	}
}
