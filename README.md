# Semafour
[![Feature Requests](https://img.shields.io/github/issues/cmuentes/vsfour/feature-request.svg)](https://github.com/cmuentes/vsfour/issues?q=is%3Aopen+is%3Aissue+label%3Afeature-request+sort%3Areactions-%2B1-desc)
[![Bugs](https://img.shields.io/github/issues/cmuentes/vsfour/bug.svg)](https://github.com/cmuentes/vsfour/issues?utf8=✓&q=is%3Aissue+is%3Aopen+label%3Abug)

## The Repository

This repository ("`Semafour`") is a fork of the [Visual Studio Code](https://code.visualstudio.com) open-source project, developed at [cmuentes/vsfour](https://github.com/cmuentes/vsfour). Not only do we work on code and issues here, but we also publish our [roadmap](https://github.com/cmuentes/vsfour/wiki/Roadmap), [monthly iteration plans](https://github.com/cmuentes/vsfour/wiki/Iteration-Plans), and our [endgame plans](https://github.com/cmuentes/vsfour/wiki/Running-the-Endgame). This source code is available to everyone under the standard [MIT license](https://github.com/cmuentes/vsfour/blob/main/LICENSE.txt).

## Semafour

<p align="center">
  <img alt="Semafour in action" src="https://github.com/user-attachments/assets/56af271c-949d-454c-a3ea-16188c063414">
</p>

[Semafour](https://github.com/cmuentes/vsfour) is a fork of the `Code - OSS` repository with its own customizations.

[Semafour](https://github.com/cmuentes/vsfour) combines the simplicity of a code editor with what developers need for their core edit-build-debug cycle. It provides comprehensive code editing, navigation, and understanding support along with lightweight debugging, a rich extensibility model, and lightweight integration with existing tools.

Semafour is updated regularly with new features and bug fixes.

## Contributing

There are many ways in which you can participate in this project, for example:

* [Submit bugs and feature requests](https://github.com/cmuentes/vsfour/issues), and help us verify them as they are checked in
* Review [source code changes](https://github.com/cmuentes/vsfour/pulls)
* Review the [documentation](https://github.com/cmuentes/vsfour) and make pull requests for anything from typos to new content.

If you are interested in fixing issues and contributing directly to the codebase, please see the document [How to Contribute](https://github.com/cmuentes/vsfour/wiki/How-to-Contribute), which covers the following:

* [How to build and run from source](https://github.com/cmuentes/vsfour/wiki/How-to-Contribute)
* [The development workflow, including debugging and running tests](https://github.com/cmuentes/vsfour/wiki/How-to-Contribute#debugging)
* [Coding guidelines](https://github.com/cmuentes/vsfour/wiki/Coding-Guidelines)
* [Submitting pull requests](https://github.com/cmuentes/vsfour/wiki/How-to-Contribute#pull-requests)
* [Finding an issue to work on](https://github.com/cmuentes/vsfour/wiki/How-to-Contribute#where-to-contribute)

## Feedback

* Ask a question on [Stack Overflow](https://stackoverflow.com/questions/tagged/vscode)
* [Request a new feature](CONTRIBUTING.md)
* Upvote [popular feature requests](https://github.com/cmuentes/vsfour/issues?q=is%3Aopen+is%3Aissue+label%3Afeature-request+sort%3Areactions-%2B1-desc)
* [File an issue](https://github.com/cmuentes/vsfour/issues)

See our [wiki](https://github.com/cmuentes/vsfour/wiki/Feedback-Channels) for a description of each of these channels and information on some other available community-driven channels.

## Related Projects

Many of the core components and extensions to Semafour live in their own repositories on GitHub. For a complete list, please visit the [Related Projects](https://github.com/cmuentes/vsfour/wiki/Related-Projects) page on our [wiki](https://github.com/cmuentes/vsfour/wiki).

## Bundled Extensions

Semafour includes a set of built-in extensions located in the [extensions](extensions) folder, including grammars and snippets for many languages. Extensions that provide rich language support (inline suggestions, Go to Definition) for a language have the suffix `language-features`. For example, the `json` extension provides coloring for `JSON` and the `json-language-features` extension provides rich language support for `JSON`.

## Development Container

This repository includes a Visual Studio Code Dev Containers / GitHub Codespaces development container.

* For [Dev Containers](https://aka.ms/vscode-remote/download/containers), use the **Dev Containers: Clone Repository in Container Volume...** command, which creates a Docker volume for better disk I/O on macOS and Windows.
  * If you already have VS Code and Docker installed, you can also click [here](https://vscode.dev/redirect?url=vscode://ms-vscode-remote.remote-containers/cloneInVolume?url=https://github.com/cmuentes/vsfour) to get started. This will cause VS Code to automatically install the Dev Containers extension if needed, clone the source code into a container volume, and spin up a dev container for use.

* For Codespaces, install the [GitHub Codespaces](https://marketplace.visualstudio.com/items?itemName=GitHub.codespaces) extension in VS Code, and use the **Codespaces: Create New Codespace** command.

Docker / the Codespace should have at least **4 cores and 6 GB of RAM (8 GB recommended)** to run a full build. See the [development container README](.devcontainer/README.md) for more information.

## Code of Conduct

This project has adopted the [Microsoft Open Source Code of Conduct](https://opensource.microsoft.com/codeofconduct/). For more information, see the [Code of Conduct FAQ](https://opensource.microsoft.com/codeofconduct/faq/) or contact [opencode@microsoft.com](mailto:opencode@microsoft.com) with any additional questions or comments.

## License

Copyright (c) Microsoft Corporation. All rights reserved.

Licensed under the [MIT](LICENSE.txt) license.
