import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.create();

const TASK_A = ethers.id("TASK-A");
const TASK_B = ethers.id("TASK-B");
const REWARD_A = ethers.id("REWARD-A");
const REWARD_B = ethers.id("REWARD-B");

describe("LearningPoints", function () {
  let contract: any;
  let admin: any;
  let alice: any;
  let bob: any;
  let outsider: any;

  beforeEach(async function () {
    [admin, alice, bob, outsider] = await ethers.getSigners();
    const deployed = await ethers.deployContract("LearningPoints");
    await deployed.waitForDeployment();
    contract = deployed;
  });

  async function createTask(taskId: string, title = "学习任务", reward = 100n) {
    await contract.connect(admin).createTask(taskId, title, reward);
  }

  async function createReward(rewardId: string, name = "学习奖励", cost = 120n) {
    await contract.connect(admin).createReward(rewardId, name, cost);
  }

  async function completeTask(student: any, taskId: string) {
    const proof = ethers.id(`proof-${student.address}-${taskId}`);
    await contract.connect(student).submitCompletion(taskId, proof);
    await contract.connect(admin).grantPoints(student.address, taskId);
  }

  it("sets the deployer as admin", async function () {
    expect(await contract.admin()).to.equal(admin.address);
  });

  it("allows admin to create tasks and records task ids", async function () {
    await expect(contract.connect(admin).createTask(TASK_A, "完成英语课程", 100n))
      .to.emit(contract, "TaskCreated")
      .withArgs(TASK_A, "完成英语课程", 100n);

    const [title, reward, exists] = await contract.tasks(TASK_A);
    expect(title).to.equal("完成英语课程");
    expect(reward).to.equal(100n);
    expect(exists).to.equal(true);

    const taskIds = await contract.getTaskIds();
    expect(taskIds.length).to.equal(1);
    expect(taskIds[0]).to.equal(TASK_A);
    expect(await contract.taskCount()).to.equal(1n);
  });

  it("rejects invalid or unauthorized task creation", async function () {
    await expect(contract.connect(admin).createTask(ethers.ZeroHash, "任务", 10n)).to.be.revertedWith(
      "Invalid task id",
    );
    await expect(contract.connect(admin).createTask(TASK_A, "任务", 0n)).to.be.revertedWith("Invalid reward");
    await expect(contract.connect(admin).createTask(TASK_A, "", 10n)).to.be.revertedWith("Empty title");

    await createTask(TASK_A, "任务", 10n);
    await expect(contract.connect(admin).createTask(TASK_A, "重复任务", 20n)).to.be.revertedWith("Task exists");
    await expect(contract.connect(outsider).createTask(TASK_B, "任务", 20n)).to.be.revertedWith("Only admin");

    expect(await contract.taskCount()).to.equal(1n);
  });

  it("allows a student to submit completion proof once", async function () {
    await createTask(TASK_A, "完成英语课程", 100n);
    const proof = ethers.id("alice-proof");

    await expect(contract.connect(alice).submitCompletion(TASK_A, proof))
      .to.emit(contract, "SubmissionRecorded")
      .withArgs(alice.address, TASK_A, proof);

    const [proofHash, submitted, approved] = await contract.getSubmission(alice.address, TASK_A);
    expect(proofHash).to.equal(proof);
    expect(submitted).to.equal(true);
    expect(approved).to.equal(false);

    await expect(
      contract.connect(alice).submitCompletion(TASK_A, ethers.id("another-proof")),
    ).to.be.revertedWith("Already submitted");
  });

  it("rejects invalid, unknown-task, and already-completed submissions", async function () {
    await expect(
      contract.connect(alice).submitCompletion(TASK_A, ethers.id("proof")),
    ).to.be.revertedWith("Task not found");

    await createTask(TASK_A, "完成英语课程", 100n);
    await expect(contract.connect(alice).submitCompletion(TASK_A, ethers.ZeroHash)).to.be.revertedWith(
      "Invalid proof",
    );

    await completeTask(alice, TASK_A);
    await expect(
      contract.connect(alice).submitCompletion(TASK_A, ethers.id("proof-again")),
    ).to.be.revertedWith("Already completed");
  });

  it("allows admin to grant points after submission and updates balance and completion state", async function () {
    await createTask(TASK_A, "完成英语课程", 100n);
    await contract.connect(alice).submitCompletion(TASK_A, ethers.id("alice-proof"));

    await expect(contract.connect(admin).grantPoints(alice.address, TASK_A))
      .to.emit(contract, "PointsGranted")
      .withArgs(alice.address, TASK_A, 100n, 100n);

    expect(await contract.getBalance(alice.address)).to.equal(100n);
    expect(await contract.hasCompleted(alice.address, TASK_A)).to.equal(true);

    const [, submitted, approved] = await contract.getSubmission(alice.address, TASK_A);
    expect(submitted).to.equal(true);
    expect(approved).to.equal(true);
  });

  it("rejects unauthorized, zero-address, unknown-task, or duplicate point grants", async function () {
    await createTask(TASK_A, "完成英语课程", 100n);

    await expect(contract.connect(alice).grantPoints(alice.address, TASK_A)).to.be.revertedWith("Only admin");
    await expect(contract.connect(admin).grantPoints(ethers.ZeroAddress, TASK_A)).to.be.revertedWith(
      "Zero student",
    );
    await expect(contract.connect(admin).grantPoints(alice.address, TASK_B)).to.be.revertedWith("Task not found");
    await expect(contract.connect(admin).grantPoints(alice.address, TASK_A)).to.be.revertedWith(
      "No pending submission",
    );

    await contract.connect(alice).submitCompletion(TASK_A, ethers.id("alice-proof"));
    await contract.connect(admin).grantPoints(alice.address, TASK_A);

    await expect(contract.connect(admin).grantPoints(alice.address, TASK_A)).to.be.revertedWith(
      "Already completed",
    );
    expect(await contract.getBalance(alice.address)).to.equal(100n);
  });

  it("lets multiple students complete the same task independently", async function () {
    await createTask(TASK_A, "完成英语课程", 100n);
    await createTask(TASK_B, "每日学习打卡", 50n);

    await completeTask(alice, TASK_A);
    await completeTask(bob, TASK_A);
    await completeTask(bob, TASK_B);

    expect(await contract.getBalance(alice.address)).to.equal(100n);
    expect(await contract.getBalance(bob.address)).to.equal(150n);
    expect(await contract.hasCompleted(alice.address, TASK_A)).to.equal(true);
    expect(await contract.hasCompleted(alice.address, TASK_B)).to.equal(false);
    expect(await contract.hasCompleted(bob.address, TASK_B)).to.equal(true);
  });

  it("allows admin to reject a pending submission and lets the student resubmit", async function () {
    await createTask(TASK_A, "完成英语课程", 100n);
    await contract.connect(alice).submitCompletion(TASK_A, ethers.id("first-proof"));

    await expect(contract.connect(admin).rejectSubmission(alice.address, TASK_A, "凭证不清晰"))
      .to.emit(contract, "SubmissionRejected")
      .withArgs(alice.address, TASK_A, "凭证不清晰");

    let [proofHash, submitted, approved] = await contract.getSubmission(alice.address, TASK_A);
    expect(proofHash).to.equal(ethers.ZeroHash);
    expect(submitted).to.equal(false);
    expect(approved).to.equal(false);
    expect(await contract.getBalance(alice.address)).to.equal(0n);

    await expect(contract.connect(admin).grantPoints(alice.address, TASK_A)).to.be.revertedWith(
      "No pending submission",
    );

    const secondProof = ethers.id("second-proof");
    await contract.connect(alice).submitCompletion(TASK_A, secondProof);
    await contract.connect(admin).grantPoints(alice.address, TASK_A);

    [proofHash, submitted, approved] = await contract.getSubmission(alice.address, TASK_A);
    expect(proofHash).to.equal(secondProof);
    expect(submitted).to.equal(true);
    expect(approved).to.equal(true);
    expect(await contract.getBalance(alice.address)).to.equal(100n);
  });

  it("rejects unauthorized or invalid submission rejection", async function () {
    await createTask(TASK_A, "完成英语课程", 100n);

    await expect(
      contract.connect(alice).rejectSubmission(alice.address, TASK_A, "原因"),
    ).to.be.revertedWith("Only admin");
    await expect(contract.connect(admin).rejectSubmission(ethers.ZeroAddress, TASK_A, "原因")).to.be.revertedWith(
      "Zero student",
    );
    await expect(contract.connect(admin).rejectSubmission(alice.address, TASK_B, "原因")).to.be.revertedWith(
      "Task not found",
    );
    await expect(contract.connect(admin).rejectSubmission(alice.address, TASK_A, "原因")).to.be.revertedWith(
      "No pending submission",
    );

    await completeTask(alice, TASK_A);
    await expect(contract.connect(admin).rejectSubmission(alice.address, TASK_A, "原因")).to.be.revertedWith(
      "No pending submission",
    );
  });

  it("allows admin to create rewards and validates reward input", async function () {
    await expect(contract.connect(outsider).createReward(REWARD_A, "课程优惠券", 120n)).to.be.revertedWith(
      "Only admin",
    );
    await expect(contract.connect(admin).createReward(ethers.ZeroHash, "课程优惠券", 120n)).to.be.revertedWith(
      "Invalid reward id",
    );
    await expect(contract.connect(admin).createReward(REWARD_A, "课程优惠券", 0n)).to.be.revertedWith(
      "Invalid cost",
    );
    await expect(contract.connect(admin).createReward(REWARD_A, "", 120n)).to.be.revertedWith("Empty name");

    await expect(contract.connect(admin).createReward(REWARD_A, "课程优惠券", 120n))
      .to.emit(contract, "RewardCreated")
      .withArgs(REWARD_A, "课程优惠券", 120n);

    const [name, cost, exists] = await contract.rewards(REWARD_A);
    expect(name).to.equal("课程优惠券");
    expect(cost).to.equal(120n);
    expect(exists).to.equal(true);

    const rewardIds = await contract.getRewardIds();
    expect(rewardIds.length).to.equal(1);
    expect(rewardIds[0]).to.equal(REWARD_A);
    expect(await contract.rewardCount()).to.equal(1n);

    await expect(contract.connect(admin).createReward(REWARD_A, "重复奖励", 80n)).to.be.revertedWith(
      "Reward exists",
    );
  });

  it("deducts points and records a redemption when balance is sufficient", async function () {
    await createTask(TASK_A, "完成英语课程", 100n);
    await createTask(TASK_B, "每日学习打卡", 50n);
    await completeTask(alice, TASK_A);
    await completeTask(alice, TASK_B);
    await createReward(REWARD_A, "课程优惠券", 120n);

    await expect(contract.connect(alice).redeemPoints(REWARD_A))
      .to.emit(contract, "PointsRedeemed")
      .withArgs(alice.address, REWARD_A, 120n, 30n, 1n);

    expect(await contract.getBalance(alice.address)).to.equal(30n);
    expect(await contract.getRedemptionCount(alice.address, REWARD_A)).to.equal(1n);

    const records = await contract.getRedemptions(alice.address);
    expect(records.length).to.equal(1);
    expect(records[0][0]).to.equal(REWARD_A);
    expect(records[0][1]).to.equal(120n);
    expect(records[0][2]).to.be.greaterThan(0n);
  });

  it("allows redemption when points exactly equal the cost", async function () {
    await createTask(TASK_A, "完成英语课程", 120n);
    await completeTask(alice, TASK_A);
    await createReward(REWARD_A, "课程优惠券", 120n);

    await contract.connect(alice).redeemPoints(REWARD_A);

    expect(await contract.getBalance(alice.address)).to.equal(0n);
    expect(await contract.getRedemptionCount(alice.address, REWARD_A)).to.equal(1n);
  });

  it("rejects redemption with insufficient points or unknown reward without changing balance", async function () {
    await createTask(TASK_A, "完成英语课程", 100n);
    await completeTask(alice, TASK_A);
    await createReward(REWARD_A, "课程优惠券", 120n);

    await expect(contract.connect(alice).redeemPoints(REWARD_A)).to.be.revertedWith("Insufficient points");
    await expect(contract.connect(alice).redeemPoints(REWARD_B)).to.be.revertedWith("Reward not found");

    expect(await contract.getBalance(alice.address)).to.equal(100n);
    expect(await contract.getRedemptionCount(alice.address, REWARD_A)).to.equal(0n);
    expect((await contract.getRedemptions(alice.address)).length).to.equal(0);
  });

  it("supports repeated redemption while balance remains sufficient", async function () {
    await createTask(TASK_A, "完成英语课程", 300n);
    await completeTask(alice, TASK_A);
    await createReward(REWARD_A, "课程优惠券", 120n);

    await contract.connect(alice).redeemPoints(REWARD_A);
    await contract.connect(alice).redeemPoints(REWARD_A);

    expect(await contract.getBalance(alice.address)).to.equal(60n);
    expect(await contract.getRedemptionCount(alice.address, REWARD_A)).to.equal(2n);
    expect((await contract.getRedemptions(alice.address)).length).to.equal(2);

    await expect(contract.connect(alice).redeemPoints(REWARD_A)).to.be.revertedWith("Insufficient points");
    expect(await contract.getBalance(alice.address)).to.equal(60n);
  });

  it("only deducts the caller's points across multiple accounts", async function () {
    await createTask(TASK_A, "完成英语课程", 150n);
    await completeTask(alice, TASK_A);
    await completeTask(bob, TASK_A);
    await createReward(REWARD_A, "课程优惠券", 120n);

    await contract.connect(alice).redeemPoints(REWARD_A);
    expect(await contract.getBalance(alice.address)).to.equal(30n);
    expect(await contract.getBalance(bob.address)).to.equal(150n);
    expect(await contract.getRedemptionCount(bob.address, REWARD_A)).to.equal(0n);

    await contract.connect(bob).redeemPoints(REWARD_A);
    expect(await contract.getBalance(alice.address)).to.equal(30n);
    expect(await contract.getBalance(bob.address)).to.equal(30n);
    expect(await contract.getRedemptionCount(alice.address, REWARD_A)).to.equal(1n);
    expect(await contract.getRedemptionCount(bob.address, REWARD_A)).to.equal(1n);
  });

  it("runs the course demo flow: 100 + 50 - 120 = 30", async function () {
    await createTask(TASK_A, "完成英语课程", 100n);
    await createTask(TASK_B, "每日学习打卡", 50n);
    await createReward(REWARD_A, "课程优惠券", 120n);

    await completeTask(alice, TASK_A);
    await completeTask(alice, TASK_B);
    expect(await contract.getBalance(alice.address)).to.equal(150n);

    await contract.connect(alice).redeemPoints(REWARD_A);
    expect(await contract.getBalance(alice.address)).to.equal(30n);

    await expect(contract.connect(alice).redeemPoints(REWARD_A)).to.be.revertedWith("Insufficient points");
    expect(await contract.getBalance(alice.address)).to.equal(30n);
    expect(await contract.getBalance(bob.address)).to.equal(0n);
  });
});
