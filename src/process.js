import { getExecutableDarwin, getProcessInfoUnix } from "./platform/unix.js";
import { getProcessInfoWin32 } from "./platform/windows.js";
import { getExecutableLinux } from "./platform/unix.js";
import { ansi } from "./formatting.js";

export function killProcess(pid, force = false) {
    try {
        process.kill(
            Number(pid),
            force ? "SIGKILL" : "SIGTERM"
        );

        return true;
    } catch (err) {
        switch (err.code) {
            case "ESRCH":
                console.error(ansi.red("Process does not exist."));
                break;
            case "EPERM":
                console.error(ansi.red("Permission denied."));
                break;
            default:
                console.error(err.message);
        }
        return false;
    }
}

export function getProcessInfo(pid) {
    if (process.platform === 'linux' || process.platform === 'darwin') {
        return getProcessInfoUnix(pid);
    }

    if (process.platform === 'win32') {
        return getProcessInfoWin32(pid);
    }

    throw new Error(`Unsupported operating system: ${process.platform}`);
}

export function getExecutable(pid) {
    if (process.platform === 'win32') {
        return Promise.resolve(null);
    }

    if (process.platform === 'linux') {
        return getExecutableLinux(pid).catch(() => null);
    }

    if (process.platform === 'darwin') {
        return getExecutableDarwin(pid).catch(() => null);
    }

    throw new Error(`Unsupported operating system: ${process.platform}`);
}