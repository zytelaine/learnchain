import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";

// Run the shipped application with a small DOM/RPC adapter. Requests are
// deliberately completed out of order, without depending on network timing.
class Element {
  constructor(tag = "div", id = "") {
    this.tagName = String(tag).toLowerCase();
    this.id = id;
    this.children = [];
    this.listeners = {};
    this.attributes = {};
    this._text = "";
    this.value = "";
    this.disabled = false;
    this.hidden = false;
    this.className = "";
    this.style = {};
    this.dataset = {};
    this.innerHTML = "";
    this.open = false;
  }
  get textContent() {
    if (this.children.length) {
      return this.children
        .map((child) => (typeof child === "string" ? child : child?.textContent ?? ""))
        .join("");
    }
    return this._text;
  }
  set textContent(value) {
    this._text = String(value);
    this.children = [];
  }
  get classList() {
    const element = this;
    const tokens = () => element.className.split(/\s+/).filter(Boolean);
    return {
      add(...names) {
        const set = new Set(tokens());
        names.forEach((name) => set.add(name));
        element.className = [...set].join(" ");
      },
      remove(...names) {
        const set = new Set(tokens());
        names.forEach((name) => set.delete(name));
        element.className = [...set].join(" ");
      },
      toggle(name, force) {
        const set = new Set(tokens());
        const next = force === undefined ? !set.has(name) : Boolean(force);
        if (next) set.add(name);
        else set.delete(name);
        element.className = [...set].join(" ");
        return next;
      },
      contains(name) {
        return tokens().includes(name);
      },
    };
  }
  append(child) {
    this.children.push(child);
  }
  replaceChildren(...children) {
    this.children = children;
  }
  setAttribute(key, value) {
    const text = String(value);
    this.attributes[key] = text;
    if (key === "class") this.className = text;
    if (key.startsWith("data-")) {
      const camel = key.slice(5).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
      this.dataset[camel] = text;
    }
  }
  getAttribute(key) {
    return this.attributes[key] ?? null;
  }
  removeAttribute(key) {
    delete this.attributes[key];
    if (key.startsWith("data-")) {
      const camel = key.slice(5).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
      delete this.dataset[camel];
    }
  }
  addEventListener(name, listener) {
    (this.listeners[name] ??= []).push(listener);
  }
  async fire(name, event = {}) {
    for (const listener of this.listeners[name] ?? []) {
      await listener({
        preventDefault() {},
        currentTarget: this,
        target: this,
        submitter: this,
        ...event,
      });
    }
  }
  cloneNode(deep = false) {
    const copy = new Element(this.tagName, this.id);
    copy._text = this._text;
    copy.className = this.className;
    copy.style = { ...this.style };
    copy.dataset = { ...this.dataset };
    copy.attributes = { ...this.attributes };
    copy.hidden = this.hidden;
    if (deep) {
      copy.children = this.children.map((child) =>
        child?.cloneNode ? child.cloneNode(true) : { ...child },
      );
    }
    return copy;
  }
  focus() {}
}

function deferred() {
  let resolve, reject;
  const promise = new Promise((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

function setup() {
  const nodes = new Map();
  const taskButton = new Element("button");
  const rewardButton = new Element("button");
  const document = {
    body: new Element("body"),
    getElementById(id) {
      if (!nodes.has(id)) {
        nodes.set(id, new Element(id === "refresh-btn" ? "button" : "div", id));
      }
      return nodes.get(id);
    },
    createElement: (tag) => new Element(tag),
    createTextNode: (text) => ({ textContent: String(text) }),
    querySelectorAll(selector) {
      const all = [];
      const visit = (node) => {
        if (!node || typeof node !== "object" || !node.tagName) return;
        all.push(node);
        for (const child of node.children ?? []) visit(child);
      };
      for (const node of nodes.values()) visit(node);

      if (selector === "button") {
        return [...all.filter((element) => element.tagName === "button"), taskButton, rewardButton];
      }
      if (selector === "form input") {
        return all.filter((element) => element.tagName === "input");
      }
      const attribute = selector.match(/^\[([^\]]+)\]$/);
      if (attribute) {
        const name = attribute[1];
        const dataKey = name.startsWith("data-")
          ? name.slice(5).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())
          : null;
        return all.filter(
          (element) =>
            (dataKey && element.dataset?.[dataKey] !== undefined) ||
            name in (element.attributes ?? {}),
        );
      }
      return all;
    },
  };
  const context = vm.createContext({ document, Node: Element });
  const source = readFileSync(new URL("../web/app.js", import.meta.url), "utf8")
    .replace(/^import .*;\r?\n/, "")
    .replace(/\r?\ninit\(\);\s*$/, "");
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
    getBalance: async (address) => (address === "0xAlice" ? 100n : 20n),
    getRedemptions: async () => [],
    connect: (signer) => ({ signer }),
    filters: Object.fromEntries(
      [
        "TaskCreated",
        "RewardCreated",
        "SubmissionRecorded",
        "SubmissionRejected",
        "PointsGranted",
        "PointsRedeemed",
      ].map((name) => [name, () => name]),
    ),
    queryFilter: async () => [],
    interface: { parseLog: (log) => log.event },
  };
  Object.assign(app.state, {
    read,
    config: { accounts, students: accounts },
    signers: new Map([
      [0, "alice-signer"],
      [1, "bob-signer"],
    ]),
  });
  app.bindEvents();
  return { ...app, document, read, taskButton, rewardButton };
}

async function changeAccount(app, index) {
  app.elements.accountSelect.value = String(index);
  await app.elements.accountSelect.fire("change");
}

function statText(app, index) {
  return app.elements.overviewStats.children[index]?.textContent ?? "";
}

test("a slow previous account cannot overwrite the latest account, balance, signer or status", async () => {
  const app = setup();
  const firstRead = deferred();
  const started = deferred();
  app.read.getBalance = async (address) => {
    if (address === "0xAlice") {
      started.resolve();
      return firstRead.promise;
    }
    return 20n;
  };
  const alice = changeAccount(app, 0);
  await started.promise;
  await changeAccount(app, 1);
  firstRead.resolve(100n);
  await alice;
  assert.equal(app.state.view.selectedAccount.label, "Bob");
  assert.equal(app.state.view.balance, 20n);
  assert.match(statText(app, 0), /20\s*分/);
  assert.equal(app.state.write.signer, "bob-signer");
  assert.match(app.elements.statusText.textContent, /Bob/);
  assert.equal(app.taskButton.disabled, false);
});

test("a stale read failure cannot overwrite a successful newer refresh", async () => {
  const app = setup();
  const firstRead = deferred();
  const started = deferred();
  app.read.getBalance = async (address) => {
    if (address === "0xAlice") {
      started.resolve();
      return firstRead.promise;
    }
    return 20n;
  };
  const alice = changeAccount(app, 0);
  await started.promise;
  await changeAccount(app, 1);
  firstRead.reject(new Error("old request failed"));
  await alice;
  assert.match(app.elements.statusText.textContent, /Bob/);
  assert.doesNotMatch(app.elements.statusText.textContent, /old request failed/);
  assert.equal(app.state.write.signer, "bob-signer");
});

test("switching disables transactions immediately and a failed refresh keeps them disabled until retry", async () => {
  const app = setup();
  await app.refresh();
  const pending = deferred();
  const started = deferred();
  app.read.getBalance = async () => {
    started.resolve();
    return pending.promise;
  };
  const switching = changeAccount(app, 1);
  await started.promise;
  let transactions = 0;
  await app.runTx("兑换奖励", () => {
    transactions++;
  });
  assert.equal(transactions, 0);
  assert.equal(app.taskButton.disabled, true);
  assert.equal(app.state.view, null);
  assert.equal(app.elements.studentBalanceChip.textContent, "同步中…");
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
    if (calls <= 6) {
      started.resolve();
      return delayed.promise;
    }
    return [];
  };
  const oldRefresh = app.refresh();
  await started.promise;
  await changeAccount(app, 1);
  const latestEvents = app.elements.events.children;
  delayed.resolve([
    {
      blockNumber: 1,
      transactionHash: "0xOldTransaction",
      event: { name: "TaskCreated", args: { title: "Old task", taskId: "0xOldTask", reward: 1n } },
    },
  ]);
  await oldRefresh;
  assert.equal(app.elements.events.children, latestEvents);
});

test("a confirmed transaction stays successful when refresh fails; retry performs only reads", async () => {
  const app = setup();
  await app.refresh();
  let transactions = 0;
  app.read.getBalance = async () => {
    throw new Error("RPC read failed");
  };
  await app.runTx("兑换奖励", async (writer) => {
    transactions++;
    assert.equal(writer.signer, "alice-signer");
    return { hash: "0xConfirmed", wait: async () => ({ hash: "0xConfirmed", blockNumber: 10 }) };
  });
  assert.match(app.elements.transactionStatus.textContent, /兑换奖励成功/);
  assert.match(app.elements.transactionStatus.textContent, /0xConfirmed/);
  assert.equal(app.elements.transactionStatus.className, "tx-banner ok");
  assert.match(app.elements.statusText.textContent, /交易已确认.*状态读取失败/);
  assert.equal(app.rewardButton.disabled, true);
  const confirmedReceipt = app.elements.transactionStatus.textContent;
  app.read.getBalance = async () => 30n;
  await app.elements.refreshBtn.fire("click");
  assert.equal(transactions, 1);
  assert.equal(app.elements.transactionStatus.textContent, confirmedReceipt);
  assert.equal(app.state.view.balance, 30n);
  assert.match(statText(app, 0), /30\s*分/);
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
  await app.runTx("兑换奖励", () => {
    transactions++;
  });
  assert.equal(transactions, 1);
  confirmation.resolve({ hash: "0xPending", blockNumber: 20 });
  await sending;
  assert.equal(app.elements.accountSelect.disabled, false);
  assert.match(app.elements.transactionStatus.textContent, /成功.*Alice/);
});

test("a reverted transaction is reported as failed and releases the controls", async () => {
  const app = setup();
  await app.refresh();
  await app.runTx("兑换奖励", async () => ({
    hash: "0xRejected",
    wait: async () => {
      throw new Error("Insufficient points");
    },
  }));
  assert.match(app.elements.transactionStatus.textContent, /失败.*Insufficient points/);
  assert.equal(app.elements.transactionStatus.className, "tx-banner error");
  assert.equal(app.state.busy, false);
  assert.equal(app.elements.accountSelect.disabled, false);
  assert.equal(app.rewardButton.disabled, false);
});

test("a rejected submission is derived from chain events and shown as rejected for the student", async () => {
  const app = setup();
  const taskId = "0xTaskA";
  const studentKey = "0xalice";
  app.read.getTaskIds = async () => [taskId];
  app.read.tasks = async () => ["完成英语课程单元", 100n, true];
  app.read.getSubmission = async () => ["0x" + "0".repeat(64), false, false];
  app.read.queryFilter = async (filter) => {
    if (filter !== "SubmissionRejected") return [];
    return [
      {
        blockNumber: 7,
        index: 0,
        transactionHash: "0xRejectedTx",
        event: {
          name: "SubmissionRejected",
          args: {
            student: "0xAlice",
            taskId,
            reason: "凭证未通过核验",
          },
        },
      },
    ];
  };
  await changeAccount(app, 0);
  const status = app.state.view.tasks[0].statuses[studentKey];
  assert.equal(status.status, "rejected");
  assert.equal(status.rejection.reason, "凭证未通过核验");
  const taskRow = app.elements.tasks.children[0];
  assert.match(taskRow.className, /task-rejected/);
  assert.match(taskRow.textContent, /已驳回/);
  assert.match(taskRow.textContent, /重新提交凭证/);
});
