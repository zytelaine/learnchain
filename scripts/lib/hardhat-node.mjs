import { spawn } from "node:child_process";
import { createWriteStream } from "node:fs";
import { mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const RPC_URL = "http://127.0.0.1:8545";
export const CHAIN_ID = 31337;
export const DEMO_DIR = resolve(projectRoot, ".demo");

export async function probeHardhat(timeout = 800) {
  try {
    const response = await fetch(RPC_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "web3_clientVersion", params: [] }),
      signal: AbortSignal.timeout(timeout),
    });
    if (!response.ok) return "other";
    const data = await response.json();
    return String(data.result ?? "").toLowerCase().includes("hardhat") ? "hardhat" : "other";
  } catch {
    return "down";
  }
}

export async function ensureHardhatNode() {
  const status = await probeHardhat();
  if (status === "hardhat") {
    return { node: null, started: false };
  }
  if (status === "other") {
    throw new Error("端口 8545 已被其他服务占用，请先释放端口后再运行。");
  }

  await mkdir(DEMO_DIR, { recursive: true });
  const logPath = resolve(DEMO_DIR, "hardhat.log");
  const log = createWriteStream(logPath, { flags: "a" });
  log.write(`\n=== Hardhat 节点启动 ${new Date().toISOString()} ===\n`);

  const node = spawn(
    process.execPath,
    ["node_modules/hardhat/dist/src/cli.js", "node", "--hostname", "127.0.0.1"],
    { cwd: projectRoot, stdio: ["ignore", "pipe", "pipe"], windowsHide: true },
  );
  node.stdout.pipe(log, { end: false });
  node.stderr.pipe(log, { end: false });
  node.on("close", () => log.end());

  for (let i = 0; i < 60; i++) {
    await new Promise((resolveWait) => setTimeout(resolveWait, 500));
    if ((await probeHardhat(500)) === "hardhat") {
      return { node, started: true, logPath };
    }
    if (node.exitCode !== null) {
      break;
    }
  }

  node.kill();
  throw new Error(`Hardhat 节点启动失败，请检查日志：${logPath}`);
}

export async function stopNodeIfStarted(handle) {
  if (handle?.started && handle.node) {
    handle.node.kill();
    await new Promise((resolveWait) => setTimeout(resolveWait, 300));
  }
}
