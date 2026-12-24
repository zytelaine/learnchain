import * as ethers from "/ethers.js";

const elements = {
  accountSelect: document.getElementById("account-select"),
  accountRole: document.getElementById("account-role"),
  accountAddress: document.getElementById("account-address"),
  myBalance: document.getElementById("my-balance"),
  myCompleted: document.getElementById("my-completed"),
  myRedemptions: document.getElementById("my-redemptions"),
  refreshBtn: document.getElementById("refresh-btn"),
  status: document.getElementById("status"),
  transactionStatus: document.getElementById("transaction-status"),
  tasks: document.getElementById("tasks"),
  rewards: document.getElementById("rewards"),
  events: document.getElementById("events"),
  contractAddress: document.getElementById("contract-address"),
  createTaskForm: document.getElementById("create-task-form"),
  taskId: document.getElementById("task-id"),
  taskTitle: document.getElementById("task-title"),
  taskReward: document.getElementById("task-reward"),
  createRewardForm: document.getElementById("create-reward-form"),
  rewardId: document.getElementById("reward-id"),
  rewardName: document.getElementById("reward-name"),
  rewardCost: document.getElementById("reward-cost"),
};

const state = {
  config: null,
  provider: null,
  read: null,
  write: null,
  signers: new Map(),
  selectedIndex: 0,
  busy: false,
  loading: true,
  refreshVersion: 0,
  view: null,
};

function shortAddress(value) {
  return `${value.slice(0, 6)}…${value.slice(-4)}`;
}

function shortHash(value) {
  return `${value.slice(0, 10)}…${value.slice(-6)}`;
}

function addressLabel(address) {
  const target = String(address).toLowerCase();
  const account = state.config?.accounts.find((item) => item.address.toLowerCase() === target);
  return account ? account.label : shortAddress(String(address));
}

function taskTitle(taskId) {
  const task = state.view?.tasks.find((item) => item.id.toLowerCase() === String(taskId).toLowerCase());
  return task ? task.title : shortHash(String(taskId));
}

function rewardName(rewardId) {
  const reward = state.view?.rewards.find((item) => item.id.toLowerCase() === String(rewardId).toLowerCase());
  return reward ? reward.name : shortHash(String(rewardId));
}

function errorText(error) {
  const candidates = [
    error?.reason,
    error?.info?.error?.message,
    error?.error?.reason,
    error?.shortMessage,
    error?.message,
  ];
  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim()) {
      return candidate.replace(/^execution reverted:\s*/i, "").replace(/^"|"$/g, "");
    }
  }
  return "未知错误";
}

function setStatus(message, kind = "info") {
  elements.status.textContent = message;
  elements.status.className = `status ${kind}`;
}

function setTransactionStatus(message, kind = "info") {
  elements.transactionStatus.hidden = false;
  elements.transactionStatus.textContent = message;
  elements.transactionStatus.className = `status ${kind}`;
}

function updateControls() {
  const ready = !state.busy && !state.loading && state.write &&
    state.view?.selectedAccount.index === state.selectedIndex;
  document.querySelectorAll("button").forEach((button) => {
    button.disabled = button === elements.refreshBtn ? state.busy : !ready;
  });
  elements.accountSelect.disabled = state.busy;
}

function appendChildren(node, children) {
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    if (Array.isArray(child)) {
      appendChildren(node, child);
    } else {
      node.append(child instanceof Node ? child : document.createTextNode(String(child)));
    }
  }
}

function h(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props || {})) {
    if (value === undefined || value === null || value === false) continue;
    if (key === "class") {
      node.className = value;
    } else if (key === "text") {
      node.textContent = value;
    } else if (key.startsWith("on") && typeof value === "function") {
      node.addEventListener(key.slice(2).toLowerCase(), value);
    } else if (key === "disabled") {
      node.disabled = Boolean(value);
    } else if (key === "title") {
      node.title = String(value);
    } else {
      node.setAttribute(key, value === true ? "" : String(value));
    }
  }
  appendChildren(node, children);
  return node;
}

async function runTx(label, action) {
  if (state.busy || state.loading || !state.write ||
      state.view?.selectedAccount.index !== state.selectedIndex) return;
  state.busy = true;
  const writer = state.write;
  const account = state.view.selectedAccount;
  updateControls();
  try {
    let receipt;
    try {
      setTransactionStatus(`${label}（${account.label}）：等待本地账户签名并发送交易…`);
      const tx = await action(writer);
      setTransactionStatus(`${label}：交易 ${tx.hash} 已提交，等待区块确认…`);
      receipt = await tx.wait();
    } catch (error) {
      setTransactionStatus(`${label} 失败：${errorText(error)}`, "error");
      return;
    }

    // Keep the confirmed receipt visible independently of subsequent reads.
    setTransactionStatus(
      `${label} 成功 · ${account.label} · 区块 ${receipt.blockNumber} · 交易 ${receipt.hash}`,
      "ok",
    );
    try {
      if (await refresh()) setStatus("交易已确认，已刷新链上状态。", "ok");
    } catch (error) {
      setStatus(`交易已确认，但状态读取失败：${errorText(error)}。请点击“重新读取状态”，无需重复提交交易。`, "error");
    }
  } finally {
    state.busy = false;
    updateControls();
  }
}

async function refresh() {
  const version = ++state.refreshVersion;
  const contract = state.read;
  const selectedAccount =
    state.config.accounts.find((account) => account.index === state.selectedIndex) ??
    state.config.accounts[0];
  const selectedAddress = selectedAccount.address;
  const selectedKey = selectedAddress.toLowerCase();
  const isCurrent = () => version === state.refreshVersion &&
    selectedAccount.index === state.selectedIndex;

  state.loading = true;
  state.view = null;
  state.write = null;
  elements.accountRole.textContent = selectedAccount.label;
  elements.accountAddress.textContent = shortAddress(selectedAddress);
  elements.accountAddress.title = selectedAddress;
  elements.myBalance.textContent = "—";
  elements.myCompleted.textContent = "—";
  elements.myRedemptions.textContent = "—";
  elements.tasks.replaceChildren(h("div", { class: "empty" }, "正在读取链上任务…"));
  elements.rewards.replaceChildren(h("div", { class: "empty" }, "正在读取链上奖励…"));
  updateControls();

  try {
    const [taskIds, rewardIds, admin] = await Promise.all([
      contract.getTaskIds(),
      contract.getRewardIds(),
      contract.admin(),
    ]);

    const tasks = [];
    for (const taskId of taskIds) {
      const [title, reward] = await contract.tasks(taskId);
      const submissions = {};
      for (const student of state.config.students) {
        const [proofHash, submitted, approved] = await contract.getSubmission(student.address, taskId);
        submissions[student.address.toLowerCase()] = { proofHash, submitted, approved };
      }
      tasks.push({ id: taskId, title, reward, submissions });
    }

    const rewards = [];
    for (const rewardId of rewardIds) {
      const [name, cost] = await contract.rewards(rewardId);
      const counts = {};
      for (const student of state.config.students) {
        counts[student.address.toLowerCase()] = await contract.getRedemptionCount(student.address, rewardId);
      }
      rewards.push({ id: rewardId, name, cost, counts });
    }

    const balance = await contract.getBalance(selectedAddress);
    const redemptionHistory = await contract.getRedemptions(selectedAddress);
    const isStudent = selectedAccount.role === "student";
    let completedCount = null;
    if (isStudent) {
      completedCount = tasks.filter((task) => task.submissions[selectedKey]?.approved).length;
    }

    if (!isCurrent()) return false;
    state.view = {
      tasks,
      rewards,
      balance,
      completedCount,
      redemptionCount: redemptionHistory.length,
      admin,
      selectedAccount,
      selectedAddress,
    };

    state.write = contract.connect(state.signers.get(selectedAccount.index));
    render();
    updateControls();
    await refreshEvents(version);
    return isCurrent();
  } catch (error) {
    if (!isCurrent()) return false;
    state.view = null;
    state.write = null;
    throw error;
  } finally {
    if (isCurrent()) {
      state.loading = false;
      updateControls();
    }
  }
}

function render() {
  const view = state.view;
  if (!view) return;

  elements.accountRole.textContent = view.selectedAccount.label;
  elements.accountAddress.textContent = shortAddress(view.selectedAddress);
  elements.accountAddress.title = view.selectedAddress;
  elements.myBalance.textContent = `${view.balance} 分`;
  elements.myCompleted.textContent = view.completedCount === null ? "—" : String(view.completedCount);
  elements.myRedemptions.textContent = String(view.redemptionCount);

  renderTasks();
  renderRewards();
}

function renderTasks() {
  const view = state.view;
  if (!view.tasks.length) {
    elements.tasks.replaceChildren(h("div", { class: "empty" }, "暂无学习任务，请由管理员创建。"));
    return;
  }

  const selectedKey = view.selectedAddress.toLowerCase();
  const isStudent = view.selectedAccount.role === "student";

  const items = view.tasks.map((task) => {
    const studentRows = state.config.students.map((student) => {
      const submission = task.submissions[student.address.toLowerCase()];
      const statusText = submission.approved ? "已完成" : submission.submitted ? "待核验" : "未提交";
      const badgeClass = submission.approved
        ? "badge badge-done"
        : submission.submitted
          ? "badge badge-pending"
          : "badge badge-idle";
      const detail = submission.approved
        ? `已发放 ${task.reward} 积分`
        : submission.submitted
          ? `凭证 ${shortHash(submission.proofHash)}`
          : "尚未提交学习凭证";

      const actions =
        submission.submitted && !submission.approved
          ? h(
              "div",
              { class: "row-actions" },
              h(
                "button",
                {
                  type: "button",
                  class: "mini primary",
                  onclick: () =>
                    runTx(`确认发放（${student.label}）`, (writer) =>
                      writer.grantPoints(student.address, task.id),
                    ),
                },
                "确认发放",
              ),
              h(
                "button",
                {
                  type: "button",
                  class: "mini outline",
                  onclick: () =>
                    runTx(`驳回提交（${student.label}）`, (writer) =>
                      writer.rejectSubmission(student.address, task.id, "凭证未通过核验"),
                    ),
                },
                "驳回",
              ),
            )
          : null;

      return h(
        "div",
        { class: "student-status" },
        h("span", { class: "student-name" }, student.label),
        h("span", { class: badgeClass }, statusText),
        h("span", { class: "proof" }, detail),
        actions,
      );
    });

    const selectedSubmission = task.submissions[selectedKey];
    let submitControl;
    if (!isStudent) {
      submitControl = h(
        "div",
        { class: "role-note" },
        "当前账户不参与学员任务提交；切换到学员 Alice 或 Bob 可提交学习凭证。",
      );
    } else if (selectedSubmission.approved) {
      submitControl = h("div", { class: "submit-done" }, "你已完成该任务，积分已发放。");
    } else if (selectedSubmission.submitted) {
      submitControl = h(
        "div",
        { class: "submit-pending" },
        `已提交凭证 ${shortHash(selectedSubmission.proofHash)}，等待管理员核验。`,
      );
    } else {
      const proofInput = h("input", {
        type: "text",
        placeholder: "学习凭证说明（可选，自动计算哈希）",
        "aria-label": `任务 ${task.title} 的学习凭证说明`,
      });
      const submitButton = h(
        "button",
        {
          type: "button",
          class: "small primary",
          onclick: () => {
            const description = proofInput.value.trim();
            const proofHash = description
              ? ethers.id(description)
              : ethers.id(`${task.id}:${view.selectedAddress}:${Date.now()}`);
            runTx("提交任务凭证", (writer) => writer.submitCompletion(task.id, proofHash));
          },
        },
        "提交完成 submitCompletion()",
      );
      submitControl = h("div", { class: "submit-row" }, proofInput, submitButton);
    }

    return h(
      "div",
      { class: "item task-item" },
      h(
        "div",
        { class: "item-head" },
        h(
          "div",
          {},
          h("div", { class: "item-title" }, task.title),
          h(
            "div",
            { class: "item-meta", title: task.id },
            `任务编号 ${shortHash(task.id)}`,
          ),
        ),
        h("span", { class: "badge reward-badge" }, `+${task.reward} 积分`),
      ),
      h("div", { class: "student-status-list" }, studentRows),
      submitControl,
    );
  });

  elements.tasks.replaceChildren(...items);
}

function renderRewards() {
  const view = state.view;
  if (!view.rewards.length) {
    elements.rewards.replaceChildren(h("div", { class: "empty" }, "暂无兑换奖励，请由管理员创建。"));
    return;
  }

  const items = view.rewards.map((reward) => {
    const countsText = state.config.students
      .map((student) => {
        const label = student.label.replace("学员 ", "");
        return `${label} 已兑 ${reward.counts[student.address.toLowerCase()] ?? 0} 次`;
      })
      .join(" · ");
    const enough = view.balance >= reward.cost;
    const balanceNote = enough
      ? `当前账户余额 ${view.balance} 分`
      : `当前账户余额 ${view.balance} 分，不足（点击可验证合约拒绝）`;

    return h(
      "div",
      { class: "item reward-item" },
      h(
        "div",
        { class: "item-head" },
        h(
          "div",
          {},
          h("div", { class: "item-title" }, reward.name),
          h(
            "div",
            { class: "item-meta", title: reward.id },
            `奖励编号 ${shortHash(reward.id)} · ${countsText}`,
          ),
        ),
        h("span", { class: "badge cost-badge" }, `${reward.cost} 积分`),
      ),
      h(
        "div",
        { class: "reward-actions" },
        h("span", { class: `muted${enough ? "" : " insufficient"}` }, balanceNote),
        h(
          "button",
          {
            type: "button",
            class: "small secondary",
            onclick: () => runTx("兑换奖励", (writer) => writer.redeemPoints(reward.id)),
          },
          "兑换奖励 redeemPoints()",
        ),
      ),
    );
  });

  elements.rewards.replaceChildren(...items);
}

const eventDots = {
  TaskCreated: "event-task",
  RewardCreated: "event-reward",
  SubmissionRecorded: "event-submit",
  SubmissionRejected: "event-reject",
  PointsGranted: "event-grant",
  PointsRedeemed: "event-redeem",
};

function describeEvent(name, args) {
  switch (name) {
    case "TaskCreated":
      return `任务「${args.title}」(${shortHash(args.taskId)}) 已创建，奖励 ${args.reward} 积分`;
    case "RewardCreated":
      return `奖励「${args.name}」(${shortHash(args.rewardId)}) 已创建，兑换成本 ${args.cost} 积分`;
    case "SubmissionRecorded":
      return `${addressLabel(args.student)} 提交任务「${taskTitle(args.taskId)}」完成凭证 ${shortHash(args.proofHash)}`;
    case "SubmissionRejected":
      return `${addressLabel(args.student)} 的任务「${taskTitle(args.taskId)}」被驳回：${args.reason}`;
    case "PointsGranted":
      return `${addressLabel(args.student)} 完成任务「${taskTitle(args.taskId)}」，获得 ${args.amount} 积分，余额 ${args.newBalance} 积分`;
    case "PointsRedeemed":
      return `${addressLabel(args.student)} 兑换「${rewardName(args.rewardId)}」，扣除 ${args.cost} 积分，余额 ${args.newBalance} 积分（累计 ${args.redemptionCount} 次）`;
    default:
      return name;
  }
}

async function refreshEvents(version) {
  try {
    const contract = state.read;
    const fromBlock = state.config.blockNumber ?? 0;
    const filters = [
      contract.filters.TaskCreated(),
      contract.filters.RewardCreated(),
      contract.filters.SubmissionRecorded(),
      contract.filters.SubmissionRejected(),
      contract.filters.PointsGranted(),
      contract.filters.PointsRedeemed(),
    ];
    const logs = (
      await Promise.all(filters.map((filter) => contract.queryFilter(filter, fromBlock, "latest")))
    ).flat();
    if (version !== state.refreshVersion) return;
    logs.sort((a, b) => b.blockNumber - a.blockNumber || Number(b.index ?? 0) - Number(a.index ?? 0));

    const parsed = [];
    for (const log of logs.slice(0, 50)) {
      try {
        const event = contract.interface.parseLog(log);
        if (!event) continue;
        parsed.push({
          name: event.name,
          args: event.args,
          blockNumber: log.blockNumber,
          txHash: log.transactionHash,
        });
      } catch {
        // Ignore unrelated or unparseable logs.
      }
    }

    if (!parsed.length) {
      elements.events.replaceChildren(h("div", { class: "empty" }, "暂无链上事件。"));
      return;
    }

    const items = parsed.map((event) =>
      h(
        "div",
        { class: "event-item" },
        h("span", { class: `event-dot ${eventDots[event.name] ?? ""}` }),
        h(
          "div",
          { class: "event-body" },
          h(
            "div",
            { class: "event-title" },
            event.name,
            h("span", { class: "event-block" }, `区块 #${event.blockNumber}`),
          ),
          h("div", { class: "event-detail" }, describeEvent(event.name, event.args)),
          h("div", { class: "event-tx" }, `交易 ${shortHash(event.txHash)}`),
        ),
      ),
    );
    elements.events.replaceChildren(...items);
  } catch (error) {
    if (version !== state.refreshVersion) return;
    elements.events.replaceChildren(
      h("div", { class: "empty" }, `事件读取失败：${errorText(error)}`),
    );
  }
}

function parsePositiveInteger(rawValue, fieldName) {
  if (!/^\d+$/.test(rawValue)) {
    throw new Error(`${fieldName}必须为正整数`);
  }
  const value = BigInt(rawValue);
  if (value <= 0n) {
    throw new Error(`${fieldName}必须大于 0`);
  }
  return value;
}

function bindEvents() {
  elements.accountSelect.addEventListener("change", async () => {
    if (state.busy) {
      elements.accountSelect.value = String(state.selectedIndex);
      return;
    }
    state.selectedIndex = Number(elements.accountSelect.value);
    const account = state.config.accounts.find((item) => item.index === state.selectedIndex);
    setStatus(`已切换为 ${account?.label ?? "当前账户"}，正在刷新链上状态…`, "info");
    try {
      if (await refresh()) {
        setStatus(`当前操作账户：${account?.label ?? "当前账户"}（${shortAddress(account.address)}）`, "ok");
      }
    } catch (error) {
      setStatus(`刷新失败：${errorText(error)}`, "error");
    }
  });

  elements.refreshBtn.addEventListener("click", async () => {
    if (state.busy) return;
    setStatus("正在刷新链上状态…", "info");
    try {
      if (await refresh()) setStatus("已刷新链上状态。", "ok");
    } catch (error) {
      setStatus(`刷新失败：${errorText(error)}`, "error");
    }
  });

  elements.createTaskForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const rawId = elements.taskId.value.trim();
    const title = elements.taskTitle.value.trim();
    if (!rawId || !title) {
      setStatus("创建学习任务失败：请填写任务编号和任务名称。", "error");
      return;
    }
    let reward;
    try {
      reward = parsePositiveInteger(elements.taskReward.value.trim(), "奖励积分");
    } catch (error) {
      setStatus(`创建学习任务失败：${error.message}`, "error");
      return;
    }
    await runTx("创建学习任务", (writer) => writer.createTask(ethers.id(rawId), title, reward));
  });

  elements.createRewardForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const rawId = elements.rewardId.value.trim();
    const name = elements.rewardName.value.trim();
    if (!rawId || !name) {
      setStatus("创建兑换奖励失败：请填写奖励编号和奖励名称。", "error");
      return;
    }
    let cost;
    try {
      cost = parsePositiveInteger(elements.rewardCost.value.trim(), "兑换积分");
    } catch (error) {
      setStatus(`创建兑换奖励失败：${error.message}`, "error");
      return;
    }
    await runTx("创建兑换奖励", (writer) => writer.createReward(ethers.id(rawId), name, cost));
  });
}

async function init() {
  updateControls();
  try {
    const response = await fetch("/config.json", { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`无法读取演示配置（HTTP ${response.status}）`);
    }
    const config = await response.json();
    state.config = config;
    state.provider = new ethers.JsonRpcProvider(config.rpc, config.chainId, { cacheTimeout: -1 });
    state.read = new ethers.Contract(config.address, config.abi, state.provider);
    for (const account of config.accounts) {
      state.signers.set(account.index, await state.provider.getSigner(account.index));
    }

    for (const account of config.accounts) {
      const option = document.createElement("option");
      option.value = String(account.index);
      option.textContent = `${account.label} · ${shortAddress(account.address)}`;
      elements.accountSelect.append(option);
    }
    elements.accountSelect.value = String(state.selectedIndex);
    elements.contractAddress.textContent = `合约地址：${config.address}`;

    bindEvents();
    if (await refresh()) {
      setStatus(
        "已连接本地 Hardhat 节点。可切换账户体验提交凭证、管理员核验、积分兑换与权限拒绝流程。",
        "ok",
      );
    }
  } catch (error) {
    setStatus(
      `初始化失败：${errorText(error)}。请确认已通过 npm run web 或启动脚本运行演示服务。`,
      "error",
    );
  }
}

init();
