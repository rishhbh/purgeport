import { findAllProcesses } from "../port.js";
import { getExecutable, getProcessInfo, killProcess } from "../process.js";
import { ask } from "../prompt.js";
import { ansi } from "../formatting.js";

export async function runAll({ skipConfirmation = false, force = false, isForExtension = false } = {}) {
    const processes = await findAllProcesses();
    const result = [];
    const killedPids = new Set();

    for (const proc of processes) {
        let confirmed = skipConfirmation || force;

        if (killedPids.has(proc.pid)) {
            continue;
        }

        try {
            const command = await getProcessInfo(proc.pid);

            const details = { ...proc, ...command };

            const executable = await getExecutable(Number(proc.pid));
            details.process = executable || details.process;

            if (isForExtension) {
                result.push(details);
                continue;
            }

            console.log(`Port ${ansi.bold(details.port)} is being used by PID ${ansi.bold(proc.pid)}.`);
            console.log(`\n${ansi.dim("User")}     ${details.user}\n${ansi.dim("Command")}  ${details.args}\n${ansi.dim("Process")}  ${details.process}\n`);

            if (!confirmed) {
                const answer = await ask(ansi.yellow("Kill this process? [y/n]: "));

                confirmed = answer.trim().toLowerCase() === 'y';
            }

            if (confirmed) {
                const killed = killProcess(proc.pid, force);

                if (killed) {
                    console.log(ansi.green(`Process ${ansi.bold(details.pid)} terminated successfully.`));
                    console.log(ansi.dim("-----------------------------------------"));
                    killedPids.add(proc.pid);
                } else {
                    console.log(ansi.red(`Failed to terminate the process ${details.pid}.`))
                }

            } else {
                console.log(ansi.red(`Process ${ansi.bold(details.pid)} was not terminated.`));
                console.log(ansi.dim(`-----------------------------------------`));
            }

        } catch (error) {
            console.error(ansi.red(`Failed to inspect process ${proc.pid}: ${error.message}.`));
            continue;
        }
    }
    if (isForExtension) {
        return result;
    }
}
