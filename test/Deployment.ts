import { expect } from "chai";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { network } from "hardhat";
import { loadOrDeploy } from "../scripts/lib/contract.mjs";

const { ethers } = await network.create();

describe("Demo deployment reuse", function () {
  let directory: string;
  let deploymentPath: string;
  let admin: any;
  let alice: any;

  beforeEach(async function () {
    directory = await mkdtemp(join(tmpdir(), "learnchain-deployment-"));
    deploymentPath = join(directory, "deployment.json");
    [admin, alice] = await ethers.getSigners();
  });

  afterEach(async function () {
    await rm(directory, { recursive: true, force: true });
  });

  it("reuses the same deployment and preserves points, submissions and redemptions after reload", async function () {
    const first = await loadOrDeploy(ethers.provider, admin, deploymentPath);
    const taskId = ethers.id("restart-task");
    const rewardId = ethers.id("restart-reward");
    await (await first.contract.createTask(taskId, "重启保留任务", 150n)).wait();
    await (await first.contract.createReward(rewardId, "模拟奖励", 120n)).wait();
    await (await first.contract.connect(alice).getFunction("submitCompletion")(taskId, ethers.id("proof"))).wait();
    await (await first.contract.grantPoints(alice.address, taskId)).wait();
    await (await first.contract.connect(alice).getFunction("redeemPoints")(rewardId)).wait();
    // This is the comparison that rejected every real deployment before the fix.
    expect(await ethers.provider.getCode(first.address)).not.to.equal(first.artifact.deployedBytecode);
    const nonce = await ethers.provider.getTransactionCount(admin.address);

    // Reload the module to model a fresh server process using only disk + chain state.
    const { loadOrDeploy: reload } = await import(`../scripts/lib/contract.mjs?restart=${Date.now()}`);
    const second = await reload(ethers.provider, admin, deploymentPath);
    expect(second.reused).to.equal(true);
    expect(second.address).to.equal(first.address);
    expect(second.blockNumber).to.equal(first.blockNumber);
    expect(await ethers.provider.getTransactionCount(admin.address)).to.equal(nonce);
    expect(await second.contract.taskCount()).to.equal(1n);
    expect(await second.contract.rewardCount()).to.equal(1n);
    expect(await second.contract.getBalance(alice.address)).to.equal(30n);
    expect((await second.contract.getSubmission(alice.address, taskId)).approved).to.equal(true);
    expect((await second.contract.getRedemptions(alice.address)).length).to.equal(1);
  });

  it("deploys again when the saved address no longer has code", async function () {
    const first = await loadOrDeploy(ethers.provider, admin, deploymentPath);
    await ethers.provider.send("hardhat_setCode", [first.address, "0x"]);
    const second = await loadOrDeploy(ethers.provider, admin, deploymentPath);
    expect(second.reused).to.equal(false);
    expect(second.address).not.to.equal(first.address);
  });

  it("does not ignore runtime changes outside the immutable ranges", async function () {
    const first = await loadOrDeploy(ethers.provider, admin, deploymentPath);
    const code = await ethers.provider.getCode(first.address);
    await ethers.provider.send("hardhat_setCode", [first.address, `${code.slice(0, -2)}ff`]);
    const second = await loadOrDeploy(ethers.provider, admin, deploymentPath);
    expect(second.reused).to.equal(false);
    expect(second.address).not.to.equal(first.address);
  });

  it("does not reuse matching code owned by another admin", async function () {
    const first = await loadOrDeploy(ethers.provider, alice, deploymentPath);
    const second = await loadOrDeploy(ethers.provider, admin, deploymentPath);
    expect(second.reused).to.equal(false);
    expect(second.address).not.to.equal(first.address);
    expect(await second.contract.admin()).to.equal(admin.address);
  });

  it("does not reuse a record from another chain", async function () {
    const first = await loadOrDeploy(ethers.provider, admin, deploymentPath);
    const record = JSON.parse(await readFile(deploymentPath, "utf8"));
    await writeFile(deploymentPath, JSON.stringify({ ...record, chainId: 1 }));
    const second = await loadOrDeploy(ethers.provider, admin, deploymentPath);
    expect(second.reused).to.equal(false);
    expect(second.address).not.to.equal(first.address);
  });

  it("propagates RPC read failures without deploying or overwriting the saved record", async function () {
    await loadOrDeploy(ethers.provider, admin, deploymentPath);
    const saved = await readFile(deploymentPath, "utf8");
    const nonce = await ethers.provider.getTransactionCount(admin.address);
    const unavailableProvider = {
      getNetwork: () => ethers.provider.getNetwork(),
      getCode: async () => { throw new Error("RPC unavailable"); },
    };
    await assert.rejects(loadOrDeploy(unavailableProvider, admin, deploymentPath), /RPC unavailable/);
    expect(await readFile(deploymentPath, "utf8")).to.equal(saved);
    expect(await ethers.provider.getTransactionCount(admin.address)).to.equal(nonce);
  });
});
