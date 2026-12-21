import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { JsonRpcProvider, id } from "ethers";
import {
  CHAIN_ID,
  RPC_URL,
  ensureHardhatNode,
  projectRoot,
  stopNodeIfStarted,
} from "./lib/hardhat-node.mjs";
import { loadOrDeploy } from "./lib/contract.mjs";

const PORT = 4173;
const DEMO_TASKS = [
  { id: id("TASK-A"), title: "完成英语课程单元", reward: 100n },
  { id: id("TASK-B"), title: "每日学习打卡", reward: 50n },
];
const DEMO_REWARDS = [
  { id: id("REWARD-A"), name: "课程优惠券（模拟）", cost: 120n },
  { id: id("REWARD-B"), name: "学习文具礼包（模拟）", cost: 50n },
];

let nodeHandle;
let provider;
let server;

try {
  nodeHandle = await ensureHardhatNode();
  provider = new JsonRpcProvider(RPC_URL, undefined, { cacheTimeout: -1 });
  const network = await provider.getNetwork();
  if (network.chainId !== BigInt(CHAIN_ID)) {
    throw new Error(`仅支持 chainId ${CHAIN_ID} 的本地 Hardhat 节点`);
  }

  const adminSigner = await provider.getSigner(0);
  const deployed = await loadOrDeploy(provider, adminSigner);
  const asAdmin = deployed.contract.connect(adminSigner);

  if ((await deployed.contract.taskCount()) === 0n) {
    console.log("初始化演示任务…");
    for (const task of DEMO_TASKS) {
      const tx = await asAdmin.createTask(task.id, task.title, task.reward);
      await tx.wait();
    }
  }
  if ((await deployed.contract.rewardCount()) === 0n) {
    console.log("初始化演示奖励…");
    for (const reward of DEMO_REWARDS) {
      const tx = await asAdmin.createReward(reward.id, reward.name, reward.cost);
      await tx.wait();
    }
  }

  const accountDefs = [
    { index: 0, role: "admin", label: "管理员（平台核验）" },
    { index: 1, role: "student", label: "学员 Alice" },
    { index: 2, role: "student", label: "学员 Bob" },
    { index: 3, role: "outsider", label: "外部账户" },
  ];
  const accounts = [];
  for (const def of accountDefs) {
    const signer = await provider.getSigner(def.index);
    accounts.push({ ...def, address: await signer.getAddress() });
  }

  const config = {
    rpc: RPC_URL,
    chainId: CHAIN_ID,
    address: deployed.address,
    blockNumber: deployed.blockNumber ?? 0,
    abi: deployed.artifact.abi,
    accounts,
    students: accounts.filter((account) => account.role === "student"),
    adminAddress: accounts[0].address,
  };

  const staticFiles = new Map([
    ["/", ["web/index.html", "text/html; charset=utf-8"]],
    ["/index.html", ["web/index.html", "text/html; charset=utf-8"]],
    ["/app.js", ["web/app.js", "text/javascript; charset=utf-8"]],
    ["/styles.css", ["web/styles.css", "text/css; charset=utf-8"]],
    ["/ethers.js", ["node_modules/ethers/dist/ethers.min.js", "text/javascript; charset=utf-8"]],
  ]);

  server = createServer(async (request, response) => {
    try {
      if (request.method !== "GET") {
        response.writeHead(405);
        response.end("Method Not Allowed");
        return;
      }
      const pathname = new URL(request.url, "http://127.0.0.1").pathname;
      response.setHeader("Cache-Control", "no-store");

      if (pathname === "/config.json") {
        response.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        response.end(JSON.stringify(config));
        return;
      }

      const entry = staticFiles.get(pathname);
      if (!entry) {
        response.writeHead(404);
        response.end("Not found");
        return;
      }

      const content = await readFile(resolve(projectRoot, entry[0]));
      response.writeHead(200, { "Content-Type": entry[1] });
      response.end(content);
    } catch {
      response.writeHead(500);
      response.end("Unable to load resource");
    }
  });

  await new Promise((resolveListen, rejectListen) => {
    server.once("error", rejectListen);
    server.listen(PORT, "127.0.0.1", resolveListen);
  });

  console.log("LearnChain 学习积分演示站点已启动：http://127.0.0.1:4173");
  console.log(
    `合约地址：${deployed.address}（${deployed.reused ? "复用已有部署" : "新部署"}）`,
  );
  console.log(
    "按 Ctrl+C 停止服务" +
      (nodeHandle.started
        ? "（将同时停止本次启动的 Hardhat 节点）"
        : "（Hardhat 节点为外部复用，不会停止）"),
  );

  const shutdown = async () => {
    console.log("\n正在关闭演示服务…");
    server?.close();
    provider?.destroy();
    await stopNodeIfStarted(nodeHandle);
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
} catch (error) {
  console.error("启动失败：", error?.message ?? error);
  provider?.destroy();
  await stopNodeIfStarted(nodeHandle);
  process.exit(1);
}
