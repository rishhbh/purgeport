# purgeport

<p align="center">
  <img src="https://raw.githubusercontent.com/rishhbh/purgeport/main/assets/purgeport.png" alt="purgeport" />
</p>

A CLI tool to find and kill processes occupying network ports.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![CI](https://github.com/rishhbh/purgeport/actions/workflows/ci.yml/badge.svg)](https://github.com/rishhbh/purgeport/actions/workflows/ci.yml)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

Ever run into `Error: listen EADDRINUSE: address already in use :::3000`? **purgeport** finds whatever process is holding the port, shows you what it is, and kills it after you confirm.

---

## Features

- **Process Inspection:** Shows the user, full command, and executable path across Linux, macOS, and Windows before asking to terminate.
- **Cross-Platform Port Lookup:** Uses `lsof` on Unix/macOS and `netstat` / PowerShell on Windows to map ports to PIDs.
- **Interactive Confirmation:** Prompts before terminating any process, with the ability to bypass via `-y` / `--yes`.
- **Forceful Termination:** Pass `-f` or `--force` to immediately send `SIGKILL` instead of `SIGTERM` without prompting for confirmation.
- **Non-Interactive Mode:** Pass `-y` or `--yes` to skip confirmation prompts, ideal for CI/CD pipelines, automated scripts, or npm predev hooks.
- **JSON Output Mode:** Pass `-j` or `--json` to inspect all active listening processes and print a clean JSON array to `stdout` without killing anything — ideal for scripts, IDE plugins, and desktop extensions.
- **Direct PID Termination:** Pass `-p` or `--pid` with a PID (`purgeport -p 41280`) to terminate a process directly, or combine with `-f` (`purgeport -pf 41280`) for `SIGKILL`.
- **Combined Short Flags:** Bundle single-letter flags together (e.g., `-pf`, `-yf`, `-vh`).
- **Multi-Port & Multi-Process Support:** Check and kill processes across multiple ports in a single run (`purgeport 3000 8080 5000`), handling multiple processes bound to a port.
- **Kill All Listening Processes:** Interactively inspect and terminate processes on all active listening ports (`purgeport all`).
- **Rich Terminal Styling:** Color-coded terminal output with bold identifiers, dimmed metadata, and clear status messages. Automatically suppresses ANSI escape sequences when output is piped or redirected.
- **CLI Flag Validation:** Rejects unrecognized flags with a clear error and exit code `1`.
- **Zero External Dependencies:** Built entirely with Node.js built-ins and native operating system commands.

---

## Prerequisites

- **Node.js** (v18.0.0 or higher)
- **Supported Platforms:**
  - **Linux:** requires `lsof` and `ps` (standard on most distros)
  - **macOS:** requires `lsof` and `ps` (preinstalled)
  - **Windows:** requires PowerShell 5.1+ (preinstalled on Windows 10/11)

---

## Installation

### Global Install

```bash
# npm
npm install -g purgeport

# pnpm
pnpm add -g purgeport

# yarn
yarn global add purgeport
```

### Run via npx

```bash
npx purgeport <port>
```

---

## Usage

### Kill a process on a single port

```bash
purgeport 3000
```

When a process is found, its details are printed before asking for confirmation:

```text
Port 3000 is being used by PID 41280.

User     rishabh
Command  node server.js
Process  /home/rishabh/.nvm/versions/node/v20.0.0/bin/node

Kill this process? [y/n]: y
Process 41280 terminated successfully.
-----------------------------------------
```

### Kill processes across multiple ports

```bash
purgeport 3000 8080 5000
```

### Skip confirmation prompts (Non-interactive / CI)

Use `-y` or `--yes` to immediately terminate processes without interactive prompts:

```bash
purgeport 3000 -y
purgeport 3000 8080 --yes
```

> [!CAUTION]
> Using `purgeport all -y` terminates **all** listening processes across the entire machine without confirmation. Use with care.

### Forcefully terminate processes (`-f`, `--force`)

By default, `purgeport` attempts a graceful termination by sending `SIGTERM`. If a process is unresponsive or stubborn, pass `-f` or `--force` to immediately send `SIGKILL` without confirmation:

```bash
purgeport 3000 -f
purgeport 3000 --force
```

```text
Port 3000 is being used by PID 41280.

User     rishabh
Command  node server.js
Process  /home/rishabh/.nvm/versions/node/v20.0.0/bin/node

Process 41280 terminated successfully.
-----------------------------------------
```

> [!CAUTION]
> Because `SIGKILL` terminates processes immediately and cannot be caught, passing `-f` / `--force` skips confirmation prompts and kills matching processes right away.

### Kill all listening processes interactively

```bash
purgeport all
```

Scans every active listening port, displays its process info, and prompts for confirmation for each process.

### Output listening processes as JSON (`-j`, `--json`)

```bash
purgeport -j
purgeport --json
```

Inspects all active listening TCP processes without prompting or terminating anything, and writes the resulting JSON array to `stdout` (useful for scripts or integrations such as GNOME extensions).

### Kill a process directly by PID (`-p`, `--pid`)

```bash
purgeport -p 41280      # Send SIGTERM
purgeport -pf 41280     # Send SIGKILL (combined -p and -f)
purgeport --pid 41280 --force
```

Validates the PID, sends `SIGTERM` (or `SIGKILL` when `-f` / `--force` is included), and exits with status code `0` on success or `1` on invalid PID or failure (`ESRCH`, `EPERM`).

### CLI Options

```bash
purgeport -h, --help         # Show help message
purgeport -v, --version      # Show installed version
purgeport -y, --yes          # Skip confirmation prompts
purgeport -f, --force        # Forcefully terminate processes (SIGKILL, skips prompt)
purgeport -j, --json         # Output all listening processes as JSON (no kill)
purgeport -p, --pid <pid>    # Kill a specific PID directly (supports -pf)
```

Short flags (`-f`, `-y`, `-h`, `-v`, `-j`, `-p`) can also be combined (for example, `-pf`, `-yf`, or `-vh`).

Unrecognized flags exit with an error:

```text
$ purgeport --foo
Unknown option: --foo
Try 'purgeport --help' for available options.
```

### Environment Variables

`purgeport` detects terminal capabilities and supports standard color environment variables:

| Variable | Description |
| :--- | :--- |
| `NO_COLOR` | When set, suppresses all ANSI color and text formatting ([no-color.org](https://no-color.org/)). |
| `FORCE_COLOR` | Set to `1` (or any value other than `0`) to force color output even when piped or in CI environments. Set to `0` to disable color. |

---

## How It Works

1. **Port resolution:**
   - **Linux / macOS:** Runs `lsof -i :<port> -t` for specific ports, or `lsof -nP -iTCP -sTCP:LISTEN -Fpn` for `purgeport all`.
   - **Windows:** Runs `netstat -ano | findstr :<port>` for specific ports, or PowerShell `Get-NetTCPConnection -State Listen` for `purgeport all`.
2. **Process inspection:**
   - **Linux:** Reads `/proc/<pid>/exe` for the binary path (falling back gracefully if permission is restricted) and runs `ps -p <pid> -o user=,comm=,args=` for owner and command args.
   - **macOS:** Runs `lsof -p <pid> -d txt -Fn` for the binary path (falling back gracefully if unavailable) and `ps -p <pid> -o user=,comm=,args=` for owner and command args.
   - **Windows:** Uses PowerShell CIM (`Get-CimInstance Win32_Process`) to extract `ExecutablePath`, `CommandLine`, and process owner (`GetOwner`).
3. **Termination:**
   - Sends `process.kill(pid, "SIGKILL")` when `-f` / `--force` is used, or `process.kill(pid, "SIGTERM")` by default, reporting clear `ESRCH` / `EPERM` errors on `stderr`. Prompts for confirmation unless `-y` / `--yes`, `-f` / `--force`, or `-p` / `--pid` is used.

---

## Permissions

If a process was started by root/another user, or is bound to a privileged port (e.g., `80` or `443`), run with elevated permissions:

```bash
# Linux / macOS
sudo purgeport 80
```

On Windows, run your terminal or PowerShell as **Administrator**.

---

## Development

Clone the repo and link it locally to test changes:

```bash
git clone https://github.com/rishhbh/purgeport.git
cd purgeport
npm link
```

Now you can test `purgeport <port>` or `purgeport all` directly.

## Contributing

Contributions, issues, and feature requests are welcome!
Please check our [Contributing Guide](CONTRIBUTING.md) before submitting pull requests.

---

## Security

If you discover a potential security issue, please review our [Security Policy](SECURITY.md) for reporting guidelines.

---

## License

MIT - see [LICENSE](LICENSE) for details.

## Author

Created by [Rishabh Sharma](https://github.com/rishhbh).
