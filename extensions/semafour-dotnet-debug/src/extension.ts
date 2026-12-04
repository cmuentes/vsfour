import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';

import { CoreclrRedirectProvider } from './coreclrRedirect';
import { applyProfileToConfig, findProfile, findProfiles, parseLaunchSettings } from './launchSettings';
import { findRunnableProjects, resolveAssemblyPath } from './projectDiscovery';

const DEBUGGER_TYPE = 'semafour-coreclr';
const LAST_PROJECT_KEY = 'lastSelectedDotnetProject';

interface ProjectQuickPickItem extends vscode.QuickPickItem {
	projectPath: string;
}

export function activate(context: vscode.ExtensionContext): void {
	const output = vscode.window.createOutputChannel('Semafour .NET Debug');
	context.subscriptions.push(output);

	context.subscriptions.push(
		vscode.debug.registerDebugAdapterDescriptorFactory(
			DEBUGGER_TYPE,
			new NetCoreDbgAdapterFactory(context.extensionPath, output)
		)
	);
	context.subscriptions.push(
		vscode.debug.registerDebugConfigurationProvider(
			DEBUGGER_TYPE,
			new NetCoreDebugConfigurationProvider(context, output),
			vscode.DebugConfigurationProviderTriggerKind.Dynamic
		)
	);
	context.subscriptions.push(
		vscode.debug.registerDebugConfigurationProvider(
			'coreclr',
			new CoreclrRedirectProvider()
		)
	);
}

class NetCoreDbgAdapterFactory implements vscode.DebugAdapterDescriptorFactory {

	constructor(
		private readonly extensionPath: string,
		private readonly output: vscode.OutputChannel
	) { }

	createDebugAdapterDescriptor(): vscode.DebugAdapterDescriptor {
		const binaryPath = resolveNetCoreDbgPath(this.extensionPath);
		if (!binaryPath) {
			throw new Error(
				'netcoredbg was not found. Run "npm run fetch-debugger" in extensions/semafour-dotnet-debug to download the debugger binary.'
			);
		}
		this.output.appendLine(`Using netcoredbg: ${binaryPath}`);
		return new vscode.DebugAdapterExecutable(binaryPath, ['--interpreter=vscode']);
	}
}

function resolveNetCoreDbgPath(extensionPath: string): string | undefined {
	const platformKey = `${process.platform}-${process.arch}`;
	const binaryName = process.platform === 'win32' ? 'netcoredbg.exe' : 'netcoredbg';
	const candidate = path.join(extensionPath, 'bin', platformKey, binaryName);
	return fs.existsSync(candidate) ? candidate : undefined;
}

class NetCoreDebugConfigurationProvider implements vscode.DebugConfigurationProvider {

	constructor(
		private readonly context: vscode.ExtensionContext,
		private readonly output: vscode.OutputChannel
	) { }

	async provideDebugConfigurations(): Promise<vscode.DebugConfiguration[]> {
		const projects = await findRunnableProjects(undefined);
		if (projects.length === 0) {
			return [
				{
					type: DEBUGGER_TYPE,
					name: '.NET Core (Semafour): Launch project',
					request: 'launch'
				}
			];
		}
		return projects.map((projectPath) => ({
			type: DEBUGGER_TYPE,
			name: `Launch ${path.basename(projectPath, path.extname(projectPath))}`,
			request: 'launch',
			project: projectPath
		}));
	}

	async resolveDebugConfiguration(
		folder: vscode.WorkspaceFolder | undefined,
		config: vscode.DebugConfiguration
	): Promise<vscode.DebugConfiguration | undefined> {
		if (config.type && config.type !== DEBUGGER_TYPE) {
			return undefined;
		}
		if (!config.request) {
			config.request = 'launch';
		}
		if (config.request !== 'launch') {
			return config;
		}
		if (config.noDebug === undefined) {
			config.noDebug = false;
		}

		// VS Code delivers the raw configuration before its own variable
		// resolution, so ${workspaceFolder} must be substituted here for any
		// file-system access.
		if (typeof config.project === 'string' && config.project.length > 0) {
			const root = folder?.uri.fsPath ?? vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
			if (root) {
				config.project = config.project
					.replace(/\$\{workspaceFolder\}/g, root)
					.replace(/\$\{workspaceFolderBasename\}/g, path.basename(root));
			}
		}

		const hasExplicitProject = typeof config.project === 'string' && config.project.length > 0;
		const hasExplicitProgram = typeof config.program === 'string' && config.program.length > 0;

		let projectPath: string | undefined;
		if (hasExplicitProject) {
			// Case A: an explicit project was provided.
			projectPath = config.project;
		} else if (!hasExplicitProgram) {
			// Case B: zero-config F5 with no project or program.
			projectPath = await this.resolveZeroConfigProject(folder);
		}

		if (!projectPath) {
			if (!hasExplicitProgram) {
				this.output.appendLine('No runnable .csproj found. Set "project" (or "program") in the launch configuration.');
				return undefined;
			}
			this.output.appendLine(`No project found; using explicit program: ${config.program}`);
			return config;
		}

		const projectDir = path.dirname(projectPath);
		this.output.appendLine(`Using project: ${projectPath}`);

		if (config.preLaunchTask) {
			this.output.appendLine(`Using preLaunchTask "${config.preLaunchTask}" (skipping auto-build).`);
		}

		if (!config.program) {
			config.program = await resolveAssemblyPath(projectPath, this.output, !config.preLaunchTask);
		} else if (!config.preLaunchTask) {
			// An explicit program is used, but the project is still built so the
			// debugged assembly is current.
			await resolveAssemblyPath(projectPath, this.output, true);
		}

		if (!config.cwd) {
			config.cwd = projectDir;
		}

		await this.applyLaunchSettings(config, projectDir);

		return config;
	}

	private async resolveZeroConfigProject(folder: vscode.WorkspaceFolder | undefined): Promise<string | undefined> {
		const lastSelected = this.context.workspaceState.get<string>(LAST_PROJECT_KEY);
		if (lastSelected && fs.existsSync(lastSelected)) {
			return lastSelected;
		}
		const projects = await findRunnableProjects(folder);
		if (projects.length === 0) {
			return undefined;
		}
		if (projects.length === 1) {
			return projects[0];
		}
		const items: ProjectQuickPickItem[] = projects.map((projectPath) => ({
			label: path.basename(projectPath, path.extname(projectPath)),
			description: projectPath,
			projectPath
		}));
		const selected = await vscode.window.showQuickPick(items, {
			placeHolder: 'Select a .NET project to debug'
		});
		if (!selected) {
			return undefined;
		}
		this.context.workspaceState.update(LAST_PROJECT_KEY, selected.projectPath);
		return selected.projectPath;
	}

	private async applyLaunchSettings(config: vscode.DebugConfiguration, projectDir: string): Promise<void> {
		const settingsPath = path.join(projectDir, 'Properties', 'launchSettings.json');
		const settings = parseLaunchSettings(settingsPath);
		if (!settings) {
			return;
		}
		const profiles = findProfiles(settings);
		if (profiles.length === 0) {
			return;
		}
		let resolved = findProfile(settings, config.name ?? '');
		if (!resolved && profiles.length > 1) {
			const items: vscode.QuickPickItem[] = profiles.map((profile) => ({ label: profile.name }));
			const selected = await vscode.window.showQuickPick(items, {
				placeHolder: `Select a launchSettings.json profile for ${path.basename(projectDir)}`
			});
			if (selected) {
				resolved = profiles.find((profile) => profile.name === selected.label);
			}
		}
		if (!resolved) {
			return;
		}
		applyProfileToConfig(config, resolved, projectDir);
		this.output.appendLine(`Merged launchSettings.json profile "${resolved.name}".`);
	}
}
