#!/usr/bin/env node

import packageJson from "../package.json" with { type: "json" };
import { runAll } from "./run/all.js";
import { runSingle } from "./run/single.js";
import { ansi, helpText } from "./formatting.js";
import { killProcess } from "./process.js";
import { isValidPid } from "./port.js";

const booleanShortFlags = new Set(['f', 'y', 'h', 'v', 'j', 'p']);

const args = process.argv.slice(2).flatMap(arg => {
    if (!arg.startsWith('-') || arg.startsWith('--') || arg.length <= 2) {
        return [arg];
    }

    const flags = [...arg.slice(1)];

    if (!flags.every(flag => booleanShortFlags.has(flag))) {
        return [arg];
    }

    return flags.map(flag => `-${flag}`);
});

const options = [
    "-f", "--force",
    "-y", "--yes",
    "-h", "--help",
    "-v", "--version",
    "-j", "--json",
    "-p", "--pid"
];

const skipConfirmation = args.includes("-y") || args.includes("--yes");
const force = args.includes("-f") || args.includes("--force");
const isForExtension = args.includes("-j") || args.includes("--json");
const unknownOptions = args.find(arg => arg.startsWith("-") && !options.includes(arg));

const needsHelp = args.includes('--help') || args.includes('-h');
const version = args.includes("--version") || args.includes("-v");

const executionOptions = {
    skipConfirmation,
    force,
    isForExtension
};

if (version || needsHelp) {
    if (version) {
        console.log(ansi.bold(`purgeport v${packageJson.version}`));
    } if (needsHelp) {
        console.log(helpText);
    }
    process.exit(0);
}

if (unknownOptions) {
    console.log(`Unknown option: ${ansi.red(unknownOptions)}`);
    console.log(`Try ${ansi.bold('purgeport --help')} for available options.`);
    process.exit(1);
}

if (args.includes("--pid") || args.includes("-p")) {
    const pid = args.filter(arg => !options.includes(arg))[0];

    if (isValidPid(pid) === false) {
        console.error(ansi.red("Not a valid pid."));
        process.exit(1);
    }

    const isKilled = killProcess(Number(pid), force);
    process.exit(isKilled ? 0 : 1);
}

if (isForExtension) {
    const json = await runAll(executionOptions);
    process.stdout.write(JSON.stringify(json));
    process.exit(0);
}

const positionalArgs = args.filter(arg => !options.includes(arg));

const command = positionalArgs[0];

if (!command) {
    console.log(`${ansi.dim("Usage")}
- purgeport <port>...
- purgeport all`);

    process.exit(1);
}

if (command === 'all') {
    await runAll(executionOptions);
} else {
    await runSingle(positionalArgs, executionOptions);
}
