import { JsonRpcProvider, id } from "ethers";
import { CHAIN_ID, RPC_URL, ensureHardhatNode, stopNodeIfStarted } from "./lib/hardhat-node.mjs";
import { deployNew } from "./lib/contract.mjs";

const TASK_A = id("TASK-A");
const TASK_B = id("TASK-B");
const REWARD_A = id("REWARD-A");

let nodeHandle;
let provider;

function errorText(error) {
  return [error?.reason, error?.shortMessage, error?.message].filter(Boolean).join(" | ");
}

async function send(label, action) {
  const tx = await action();
  const receipt = await tx.wait();
  console.log(
    `  [成功] ${label}\n         交易 ${receipt.hash} | 区块 ${receipt.blockNumber} | Gas ${receipt.gasUsed}`,
  );
}

async function expectRevert(label, action, expectedReason) {
  try {
    const tx = await action();
    await tx.wait();
  } catch (error) {
    const text = errorText(error);
    if (!text.includes(expectedReason)) {
      throw new Error(`${label}: 预期拒绝原因 "${expectedReason}"，实际为 "${text}"`);
    }
    console.log(`  [拒绝] ${label}\n         合约原因 ${expectedReason}`);
    return;
  }
  throw new Error(`${label}: 预期交易失败，但实际成功`);
}

try {
  nodeHandle = await ensureHardhatNode();
  provider = new JsonRpcProvider(RPC_URL, undefined, { cacheTimeout: -1 });
  const network = await provider.getNetwork();
  if (network.chainId !== BigInt(CHAIN_ID)) {
    throw new Error(`仅支持 chainId ${CHAIN_ID} 的本地 Hardhat 节点`);
  }

  const admin = await provider.getSigner(0);
  const alice = await provider.getSigner(1);
  const bob = await provider.getSigner(2);
  const outsider = await provider.getSigner(3);
  const adminAddress = await admin.getAddress();
  const aliceAddress = await alice.getAddress();
  const bobAddress = await bob.getAddress();
  const outsiderAddress = await outsider.getAddress();

  const { address, contract } = await deployNew(provider, admin);
  const asAdmin = contract.connect(admin);
  const asAlice = contract.connect(alice);
  const asBob = contract.connect(bob);
  const asOutsider = contract.connect(outsider);

  console.log("=== LearnChain 学习积分与激励系统 · 命令行演示 ===");
  console.log(
    `节点：${nodeHandle.started ? "已自动启动本地 Hardhat 节点" : "复用已运行的本地 Hardhat 节点"}`,
  );
  console.log(`合约地址：${address}`);
  console.log(`管理员（账户 #0）：${adminAddress}`);
  console.log(`学员 Alice（账户 #1）：${aliceAddress}`);
  console.log(`学员 Bob（账户 #2）：${bobAddress}`);
  console.log(`外部账户（账户 #3）：${outsiderAddress}`);

  console.log("\n[1] 管理员创建学习任务与兑换奖励");
  await send("创建任务 TASK-A（完成英语课程单元，100 分）", () =>
    asAdmin.createTask(TASK_A, "完成英语课程单元", 100n),
  );
  await send("创建任务 TASK-B（每日学习打卡，50 分）", () =>
    asAdmin.createTask(TASK_B, "每日学习打卡", 50n),
  );
  await send("创建奖励 REWARD-A（课程优惠券，120 分）", () =>
    asAdmin.createReward(REWARD_A, "课程优惠券（模拟）", 120n),
  );

  console.log("\n[2] 权限限制验证");
  await expectRevert(
    "外部账户尝试创建任务",
    () => asOutsider.createTask(id("TASK-X"), "越权任务", 10n),
    "Only admin",
  );
  await expectRevert(
    "学员 Alice 尝试给自己发放积分",
    () => asAlice.grantPoints(aliceAddress, TASK_A),
    "Only admin",
  );
  await expectRevert(
    "学员 Alice 尝试创建兑换奖励",
    () => asAlice.createReward(id("REWARD-X"), "越权奖励", 10n),
    "Only admin",
  );

  console.log("\n[3] 学员提交完成凭证，管理员核验并发放积分");
  await send("Alice 提交 TASK-A 完成凭证", () =>
    asAlice.submitCompletion(TASK_A, id("alice-en-course-proof")),
  );
  await expectRevert(
    "管理员在 Alice 未提交 TASK-B 前直接发放",
    () => asAdmin.grantPoints(aliceAddress, TASK_B),
    "No pending submission",
  );
  await send("管理员确认 Alice 的 TASK-A 并发放 100 分", () =>
    asAdmin.grantPoints(aliceAddress, TASK_A),
  );
  await send("Alice 提交 TASK-B 完成凭证", () =>
    asAlice.submitCompletion(TASK_B, id("alice-checkin-proof")),
  );
  await send("管理员确认 Alice 的 TASK-B 并发放 50 分", () =>
    asAdmin.grantPoints(aliceAddress, TASK_B),
  );
  console.log(`  Alice 当前积分：${await contract.getBalance(aliceAddress)}`);

  console.log("\n[4] 多账户与重复领取验证");
  await send("Bob 提交同一任务 TASK-A 的完成凭证", () =>
    asBob.submitCompletion(TASK_A, id("bob-en-course-proof")),
  );
  await send("管理员确认 Bob 的 TASK-A 并发放 100 分", () =>
    asAdmin.grantPoints(bobAddress, TASK_A),
  );
  await expectRevert(
    "Alice 再次提交已完成任务 TASK-A",
    () => asAlice.submitCompletion(TASK_A, id("alice-duplicate-proof")),
    "Already completed",
  );

  console.log("\n[5] 驳回与重新提交");
  await send("Bob 提交 TASK-B 完成凭证（第一次）", () =>
    asBob.submitCompletion(TASK_B, id("bob-first-proof")),
  );
  await send("管理员驳回 Bob 的 TASK-B 提交（凭证不清晰）", () =>
    asAdmin.rejectSubmission(bobAddress, TASK_B, "凭证不清晰"),
  );
  await expectRevert(
    "管理员尝试为已驳回的提交发放积分",
    () => asAdmin.grantPoints(bobAddress, TASK_B),
    "No pending submission",
  );
  await send("Bob 重新提交 TASK-B 完成凭证（第二次）", () =>
    asBob.submitCompletion(TASK_B, id("bob-second-proof")),
  );
  await send("管理员确认 Bob 的 TASK-B 并发放 50 分", () =>
    asAdmin.grantPoints(bobAddress, TASK_B),
  );
  console.log(`  Bob 当前积分：${await contract.getBalance(bobAddress)}`);

  console.log("\n[6] 积分兑换与余额不足验证");
  await send("Alice 使用 120 分兑换 REWARD-A", () => asAlice.redeemPoints(REWARD_A));
  console.log(`  Alice 兑换后积分：${await contract.getBalance(aliceAddress)}（预期 30）`);
  await expectRevert(
    "Alice 余额不足时再次兑换 REWARD-A",
    () => asAlice.redeemPoints(REWARD_A),
    "Insufficient points",
  );
  console.log(`  Alice 失败后积分保持不变：${await contract.getBalance(aliceAddress)}`);
  await expectRevert(
    "Alice 兑换不存在的奖励",
    () => asAlice.redeemPoints(id("REWARD-404")),
    "Reward not found",
  );
  await send("Bob 使用 120 分兑换 REWARD-A", () => asBob.redeemPoints(REWARD_A));
  console.log(`  Bob 兑换后积分：${await contract.getBalance(bobAddress)}（预期 30）`);

  console.log("\n[7] 最终状态汇总");
  console.log(
    `  Alice 积分：${await contract.getBalance(aliceAddress)} | 已完成 TASK-A：${await contract.hasCompleted(aliceAddress, TASK_A)} | 已完成 TASK-B：${await contract.hasCompleted(aliceAddress, TASK_B)}`,
  );
  console.log(
    `  Bob   积分：${await contract.getBalance(bobAddress)} | 已完成 TASK-A：${await contract.hasCompleted(bobAddress, TASK_A)} | 已完成 TASK-B：${await contract.hasCompleted(bobAddress, TASK_B)}`,
  );
  console.log(
    `  Alice REWARD-A 兑换次数：${await contract.getRedemptionCount(aliceAddress, REWARD_A)} | Bob REWARD-A 兑换次数：${await contract.getRedemptionCount(bobAddress, REWARD_A)}`,
  );
  console.log(
    "\n演示完成：正常发放、权限拒绝、重复领取、驳回重提、余额不足等规则均已通过链上交易验证。",
  );
} catch (error) {
  console.error("\n演示失败：", error?.message ?? error);
  process.exitCode = 1;
} finally {
  provider?.destroy();
  if (nodeHandle?.started) {
    console.log("正在停止本次启动的本地 Hardhat 节点…");
  }
  await stopNodeIfStarted(nodeHandle);
}
