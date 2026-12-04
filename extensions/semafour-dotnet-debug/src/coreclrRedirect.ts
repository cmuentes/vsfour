import * as vscode from 'vscode';

const semafourDebuggerType = 'semafour-coreclr';

export class CoreclrRedirectProvider implements vscode.DebugConfigurationProvider {

	resolveDebugConfiguration(
		_folder: vscode.WorkspaceFolder | undefined,
		config: vscode.DebugConfiguration
	): vscode.DebugConfiguration | undefined {
		if (!isSemafourCoreclrConfig(config)) {
			return config;
		}
		config.type = semafourDebuggerType;
		return config;
	}
}

function isSemafourCoreclrConfig(config: vscode.DebugConfiguration): boolean {
	const name = typeof config.name === 'string' ? config.name : '';
	const hasProject = typeof config.project === 'string' && config.project.length > 0;
	const hasProgram = typeof config.program === 'string' && config.program.length > 0;
	return name.includes('Semafour') || (hasProject && !hasProgram);
}
