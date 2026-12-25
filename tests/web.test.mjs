import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";

// Run the shipped application with a small DOM/RPC adapter. Requests are
// deliberately completed out of order, without depending on network timing.
class Element {
  constructor(tag = "div") {
    this.tagName = tag;
    this.children = [];
    this.listeners = {};
    this.textContent = "";
    this.value = "";
    this.disabled = false;
    this.hidden = false;
  }
  append(child) { this.children.push(child); }
  replaceChildren(...children) { this.children = children; }
  setAttribute(key, value) { this[key] = value; }
  addEventListener(name, listener) { this.listeners[name] = listener; }
  async fire(name) { await this.listeners[name]?.({ preventDefault() {} }); }
}

function deferred() {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

function setup() {
  const nodes = new Map();
  const taskButton = new Element("button");
  const rewardButton = new Element("button");
  const document = {
    getElementById(id) {
      if (!nodes.has(id)) nodes.set(id, new Element(id === "refresh-btn" ? "button" : "div"));
      return nodes.get(id);
    },
    createElement: (tag) => new Element(tag),
    createTextNode: (text) => ({ textContent: text }),
    querySelectorAll() {
      const buttons = [taskButton, rewardButton];
      const visit = (node) => {
        if (node.tagName === "button") buttons.push(node);
        node.children?.forEach(visit);
      };
      nodes.forEach(visit);
      return buttons;
    },
  };
  const context = vm.createContext({ document, Node: Element });
  const source = readFileSync(new URL("../web/app.js", import.meta.url), "utf8")
    .replace(/^import .*;\n/, "")
    .replace(/\ninit\(\);\s*$/, "");
  vm.runInContext(source, context);
  const app = vm.runInContext("({ state, elements, refresh, runTx, bindEvents })", context);
  const accounts = [
    { index: 0, address: "0xAlice", label: "Alice", role: "student" },
    { index: 1, address: "0xBob", label: "Bob", role: "student" },
  ];
  const read = {
    getTaskIds: async () => [],
    getRewardIds: async () => [],
    admin: async () => "0xAdmin",
    getBalance: async (address) => address === "0xAlice" ? 100n : 20n,
    getRedemptions: async () => [],
    connect: (signer) => ({ signer }),
    filters: Object.fromEntries(["TaskCreated", "RewardCreated", "SubmissionRecorded",
      "SubmissionRejected", "PointsGranted", "PointsRedeemed"].map((name) => [name, () => name])),
    queryFilter: async () => [],
    interface: { parseLog: (log) => log.event },
  };
  Object.assign(app.state, { read, config: { accounts, students: accounts },
    signers: new Map([[0, "alice-signer"], [1, "bob-signer"]]) });
  app.bindEvents();
  return { ...app, document, read, taskButton, rewardButton };
}

async function changeAccount(app, index) {
  app.elements.accountSelect.value = String(index);
  await app.elements.accountSelect.fire("change");
}

test("a slow previous account cannot overwrite the latest account, balance, signer or status", async () => {
  const app = setup();
  const firstRead = deferred();
  app.read.getBalance = async (address) => address === "0xAlice" ? firstRead.promise : 20n;
  const alice = changeAccount(app, 0);
  await changeAccount(app, 1);
  firstRead.resolve(100n);
  await alice;
  assert.equal(app.state.view.selectedAccount.label, "Bob");
  assert.equal(app.elements.myBalance.textContent, "20 分");
  assert.equal(app.state.write.signer, "bob-signer");
  assert.match(app.elements.status.textContent, /Bob/);
  assert.equal(app.taskButton.disabled, false);
});

test("a stale read failure cannot overwrite a successful newer refresh", async () => {
  const app = setup();
  const firstRead = deferred();
  app.read.getBalance = async (address) => address === "0xAlice" ? firstRead.promise : 20n;
  const alice = changeAccount(app, 0);
  // Ensure Alice's request has reached the delayed RPC before rejecting it.
  await changeAccount(app, 1);
  firstRead.reject(new Error("old request failed"));
  await alice;
  assert.match(app.elements.status.textContent, /Bob/);
  assert.doesNotMatch(app.elements.status.textContent, /failed/);
  assert.equal(app.state.write.signer, "bob-signer");
});

test("switching disables transactions immediately and a failed refresh keeps them disabled until retry", async () => {
  const app = setup();
  await app.refresh();
  const pending = deferred();
  const started = deferred();
  app.read.getBalance = async () => { started.resolve(); return pending.promise; };
  const switching = changeAccount(app, 1);
  await started.promise;
  let transactions = 0;
  await app.runTx("兑换奖励", () => { transactions++; });
  assert.equal(transactions, 0);
  assert.equal(app.taskButton.disabled, true);
  assert.equal(app.elements.myBalance.textContent, "—");
  pending.reject(new Error("read unavailable"));
  await switching;
  assert.equal(app.state.write, null);
  assert.equal(app.rewardButton.disabled, true);
  assert.equal(app.elements.refreshBtn.disabled, false);
  app.read.getBalance = async () => 20n;
  await app.elements.refreshBtn.fire("click");
  assert.equal(app.state.write.signer, "bob-signer");
  assert.equal(app.rewardButton.disabled, false);
});

test("an old event response cannot replace events from the newest refresh", async () => {
  const app = setup();
  const delayed = deferred();
  const started = deferred();
  let calls = 0;
  app.read.queryFilter = async () => {
    calls++;
    if (calls <= 6) { started.resolve(); return delayed.promise; }
    return [];
  };
  const oldRefresh = app.refresh();
  await started.promise;
  await changeAccount(app, 1);
  const latestEvents = app.elements.events.children;
  delayed.resolve([{ blockNumber: 1, transactionHash: "0xOldTransaction",
    event: { name: "TaskCreated", args: { title: "Old task", taskId: "0xOldTask", reward: 1n } } }]);
  await oldRefresh;
  assert.equal(app.elements.events.children, latestEvents);
});

test("a confirmed transaction stays successful when refresh fails; retry performs only reads", async () => {
  const app = setup();
  await app.refresh();
  let transactions = 0;
  app.read.getBalance = async () => { throw new Error("RPC read failed"); };
  await app.runTx("兑换奖励", async (writer) => {
    transactions++;
    assert.equal(writer.signer, "alice-signer");
    return { hash: "0xConfirmed", wait: async () => ({ hash: "0xConfirmed", blockNumber: 10 }) };
  });
  assert.match(app.elements.transactionStatus.textContent, /兑换奖励 成功/);
  assert.match(app.elements.transactionStatus.textContent, /0xConfirmed/);
  assert.equal(app.elements.transactionStatus.className, "status ok");
  assert.match(app.elements.status.textContent, /交易已确认.*状态读取失败/);
  assert.equal(app.rewardButton.disabled, true);
  const confirmedReceipt = app.elements.transactionStatus.textContent;
  app.read.getBalance = async () => 30n;
  await app.elements.refreshBtn.fire("click");
  assert.equal(transactions, 1);
  assert.equal(app.elements.transactionStatus.textContent, confirmedReceipt);
  assert.equal(app.elements.myBalance.textContent, "30 分");
  assert.equal(app.rewardButton.disabled, false);
});

test("an in-flight transaction locks account changes and duplicate submissions", async () => {
  const app = setup();
  await app.refresh();
  const confirmation = deferred();
  let transactions = 0;
  const sending = app.runTx("兑换奖励", async () => {
    transactions++;
    return { hash: "0xPending", wait: () => confirmation.promise };
  });
  assert.equal(app.elements.accountSelect.disabled, true);
  assert.equal(app.elements.refreshBtn.disabled, true);
  await changeAccount(app, 1);
  assert.equal(app.state.selectedIndex, 0);
  assert.equal(app.elements.accountSelect.value, "0");
  await app.runTx("兑换奖励", () => { transactions++; });
  assert.equal(transactions, 1);
  confirmation.resolve({ hash: "0xPending", blockNumber: 20 });
  await sending;
  assert.equal(app.elements.accountSelect.disabled, false);
  assert.match(app.elements.transactionStatus.textContent, /成功.*Alice/);
});

test("a reverted transaction is reported as failed and releases the controls", async () => {
  const app = setup();
  await app.refresh();
  await app.runTx("兑换奖励", async () => ({ hash: "0xRejected", wait: async () => {
    throw new Error("Insufficient points");
  } }));
  assert.match(app.elements.transactionStatus.textContent, /失败.*Insufficient points/);
  assert.equal(app.elements.transactionStatus.className, "status error");
  assert.equal(app.state.busy, false);
  assert.equal(app.elements.accountSelect.disabled, false);
  assert.equal(app.rewardButton.disabled, false);
});
