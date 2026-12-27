import * as ethers from "/ethers.js";

const ICONS = {
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  "check-circle": '<circle cx="12" cy="12" r="9"/><path d="m8.5 12.2 2.3 2.3 4.7-4.8"/>',
  alert: '<path d="M10.3 3.6 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.6a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  "x-circle": '<circle cx="12" cy="12" r="9"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>',
  coins: '<circle cx="8" cy="8" r="5.5"/><path d="M18.5 10.2A5.5 5.5 0 1 1 10.2 18.5"/><path d="M7 6.4h.9v3.2"/><path d="m16.7 13.9.8.8-2.8 2.8"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/>',
  "book-open": '<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2Z"/><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7Z"/>',
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
  ticket: '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2"/><path d="M13 11v2"/><path d="M13 17v2"/>',
  "clipboard-plus": '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11v6"/><path d="M9 14h6"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
  award: '<circle cx="12" cy="8" r="6"/><path d="M15.5 12.9 17 22l-5-3-5 3 1.5-9.1"/>',
  repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  refresh: '<path d="M3 12a9 9 0 0 1 15.5-6.3L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15.5 6.3L3 16"/><path d="M3 21v-5h5"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  "eye-off": '<path d="m3 3 18 18"/><path d="M10.6 5.2A10.8 10.8 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-2.2 3.2"/><path d="M6.6 6.6A17.8 17.8 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  "chevron-down": '<path d="m6 9 6 6 6-6"/>',
  plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
  send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  layers: '<path d="m12 2 10 5-10 5L2 7l10-5Z"/><path d="m2 12 10 5 10-5"/><path d="m2 17 10 5 10-5"/>',
  history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>',
  inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5.1 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.8 4H7.2a2 2 0 0 0-1.7 1.1Z"/>',
  activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
  hash: '<path d="M4 9h16"/><path d="M4 15h16"/><path d="M10 3 8 21"/><path d="M16 3l-2 18"/>',
  sparkles: '<path d="m12 3-1.5 4.5L6 9l4.5 1.5L12 15l1.5-4.5L18 9l-4.5-1.5L12 3Z"/><path d="m19 15-.8 2.2L16 18l2.2.8L19 21l.8-2.2L22 18l-2.2-.8L19 15Z"/>',
};

const ROLE_META = {
  admin: {
    eyebrow: "ADMIN CONSOLE",
    title: "管理控制台",
    subtitle: "审核学员提交的学习凭证，发放积分，并维护学习任务与兑换奖励目录。",
  },
  student: {
    eyebrow: "LEARNER WORKSPACE",
    title: "学习激励工作台",
    subtitle: "完成学习任务并提交凭证，管理员核验通过后获得积分，再用积分兑换学习奖励。",
  },
  outsider: {
    eyebrow: "READ-ONLY VIEW",
    title: "链上数据只读浏览",
    subtitle: "当前账户没有管理与学员权限，可查看学习任务、奖励目录和链上活动，并在下方演示权限拒绝。",
  },
};

const STATUS_META = {
  idle: { label: "未提交", tone: "idle", icon: "clock" },
  pending: { label: "待审核", tone: "pending", icon: "clock" },
  approved: { label: "已完成", tone: "approved", icon: "check-circle" },
  rejected: { label: "已驳回", tone: "rejected", icon: "x-circle" },
};

const EVENT_META = {
  TaskCreated: { category: "task", label: "任务创建", icon: "clipboard-plus", tone: "task" },
  RewardCreated: { category: "reward", label: "奖励创建", icon: "gift", tone: "reward" },
  SubmissionRecorded: { category: "submission", label: "凭证提交", icon: "upload", tone: "submit" },
  SubmissionRejected: { category: "submission", label: "凭证驳回", icon: "x-circle", tone: "reject" },
  PointsGranted: { category: "points", label: "积分发放", icon: "award", tone: "grant" },
  PointsRedeemed: { category: "points", label: "奖励兑换", icon: "repeat", tone: "redeem" },
};

const REVERT_TRANSLATIONS = {
  "Only admin": "仅管理员可执行该操作",
  "Insufficient points": "积分不足，无法兑换",
  "Reward not found": "奖励不存在",
  "Task not found": "学习任务不存在",
  "Already completed": "该任务已完成，不能重复领取",
  "Already submitted": "已提交凭证，正在等待管理员核验",
  "No pending submission": "没有待核验的提交记录",
  "Task exists": "任务编号已存在",
  "Reward exists": "奖励编号已存在",
  "Invalid reward": "奖励积分必须大于 0",
  "Invalid cost": "兑换成本必须大于 0",
  "Empty title": "任务名称不能为空",
  "Empty name": "奖励名称不能为空",
  "Invalid task id": "任务编号无效",
  "Invalid reward id": "奖励编号无效",
  "Invalid proof": "凭证哈希无效",
  "Zero student": "学员地址无效",
};

const elements = {
  busyBar: document.getElementById("busy-bar"),
  accountAvatar: document.getElementById("account-avatar"),
  accountSelect: document.getElementById("account-select"),
  refreshBtn: document.getElementById("refresh-btn"),
  pageEyebrow: document.getElementById("page-eyebrow"),
  pageTitle: document.getElementById("page-title"),
  pageSubtitle: document.getElementById("page-subtitle"),
  roleAvatar: document.getElementById("role-avatar"),
  roleName: document.getElementById("role-name"),
  roleBadge: document.getElementById("role-badge"),
  roleAddress: document.getElementById("role-address"),
  copyRoleAddressBtn: document.getElementById("copy-role-address-btn"),
  overviewStats: document.getElementById("overview-stats"),
  status: document.getElementById("status"),
  statusIcon: document.getElementById("status-icon"),
  statusText: document.getElementById("status-text"),
  transactionStatus: document.getElementById("transaction-status"),
  studentTaskProgress: document.getElementById("student-task-progress"),
  studentProgressTrack: document.getElementById("student-progress-track"),
  studentProgressFill: document.getElementById("student-progress-fill"),
  studentProgressLabel: document.getElementById("student-progress-label"),
  tasks: document.getElementById("tasks"),
  studentBalanceChip: document.getElementById("student-balance-chip"),
  rewards: document.getElementById("rewards"),
  redemptionHistory: document.getElementById("redemption-history"),
  adminPendingChip: document.getElementById("admin-pending-chip"),
  pendingList: document.getElementById("pending-list"),
  adminTaskChip: document.getElementById("admin-task-chip"),
  adminTasksList: document.getElementById("admin-tasks-list"),
  adminRewardChip: document.getElementById("admin-reward-chip"),
  adminRewardsList: document.getElementById("admin-rewards-list"),
  guestTaskChip: document.getElementById("guest-task-chip"),
  guestTasksList: document.getElementById("guest-tasks-list"),
  guestRewardChip: document.getElementById("guest-reward-chip"),
  guestRewardsList: document.getElementById("guest-rewards-list"),
  adminTabButtons: document.querySelectorAll("[data-admin-tab]"),
  createTaskForm: document.getElementById("create-task-form"),
  taskId: document.getElementById("task-id"),
  taskTitle: document.getElementById("task-title"),
  taskReward: document.getElementById("task-reward"),
  createRewardForm: document.getElementById("create-reward-form"),
  rewardId: document.getElementById("reward-id"),
  rewardName: document.getElementById("reward-name"),
  rewardCost: document.getElementById("reward-cost"),
  permPanel: document.getElementById("perm-panel"),
  permDesc: document.getElementById("perm-desc"),
  permTestBtn: document.getElementById("perm-test-btn"),
  filterTabs: document.querySelectorAll("[data-event-filter]"),
  explorerSummary: document.getElementById("explorer-summary"),
  explorerBlock: document.getElementById("explorer-block"),
  events: document.getElementById("events"),
  contractAddress: document.getElementById("contract-address"),
  copyContractBtn: document.getElementById("copy-contract-btn"),
  toast: document.getElementById("toast"),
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
  eventFilter: "all",
  adminTab: "task",
  expandedEvents: new Set(),
  blockTimes: new Map(),
  toastTimer: null,
};

function svgMarkup(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] ?? ""}</svg>`;
}

function icon(name, size = 18, className = "") {
  const span = document.createElement("span");
  span.className = className ? `icon ${className}` : "icon";
  if (span.style) {
    span.style.width = `${size}px`;
    span.style.height = `${size}px`;
  }
  span.setAttribute("aria-hidden", "true");
  span.innerHTML = svgMarkup(name);
  return span;
}

function hydrateIcons(root = document) {
  root.querySelectorAll("[data-icon]").forEach((node) => {
    const name = node.dataset.icon;
    const size = Number(node.dataset.iconSize || 18);
    node.innerHTML = svgMarkup(name);
    if (!node.style.width) node.style.width = `${size}px`;
    if (!node.style.height) node.style.height = `${size}px`;
    node.removeAttribute("data-icon");
    node.removeAttribute("data-icon-size");
  });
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
    } else if (key === "style" && typeof value === "object") {
      if (node.style) Object.assign(node.style, value);
    } else if (key === "dataset" && typeof value === "object") {
      if (node.dataset) Object.assign(node.dataset, value);
    } else if (key.startsWith("on") && typeof value === "function") {
      node.addEventListener(key.slice(2).toLowerCase(), value);
    } else if (key === "disabled") {
      node.disabled = true;
      node.dataset.locked = "true";
      node.setAttribute("aria-disabled", "true");
    } else if (key === "hidden") {
      node.hidden = true;
    } else {
      node.setAttribute(key, value === true ? "" : String(value));
    }
  }
  appendChildren(node, children);
  return node;
}

function shortAddress(value) {
  const text = String(value ?? "");
  return text.length > 12 ? `${text.slice(0, 6)}…${text.slice(-4)}` : text;
}

function shortHash(value) {
  const text = String(value ?? "");
  return text.length > 18 ? `${text.slice(0, 10)}…${text.slice(-6)}` : text;
}

function formatPoints(value) {
  return String(value ?? 0);
}

function pad2(value) {
  return String(value).padStart(2, "0");
}

function formatClock(seconds) {
  if (seconds === null || seconds === undefined) return "";
  const date = new Date(Number(seconds) * 1000);
  if (Number.isNaN(date.getTime())) return "";
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`;
}

function formatDateTime(seconds) {
  if (seconds === null || seconds === undefined) return "时间未知";
  const date = new Date(Number(seconds) * 1000);
  if (Number.isNaN(date.getTime())) return "时间未知";
  return `${pad2(date.getMonth() + 1)}-${pad2(date.getDate())} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

function formatFullDateTime(seconds) {
  if (seconds === null || seconds === undefined) return "";
  const date = new Date(Number(seconds) * 1000);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("zh-CN", { hour12: false });
}

function roleLabel(role) {
  if (role === "admin") return "管理员";
  if (role === "student") return "学员";
  return "只读访客";
}

function studentName(account) {
  return account.label.replace(/^学员\s*/, "").trim() || "学员";
}

function accountDisplayName(account) {
  if (account.role === "admin") return "管理员 · 平台核验";
  if (account.role === "student") return `学员 · ${studentName(account)}`;
  return "只读访客";
}

function accountAvatarText(account) {
  if (account.role === "admin") return "管";
  if (account.role === "student") return (studentName(account)[0] || "学").toUpperCase();
  return "访";
}

function addressLabel(address) {
  const target = String(address ?? "").toLowerCase();
  const account = state.config?.accounts.find((item) => item.address.toLowerCase() === target);
  if (!account) return shortAddress(String(address ?? ""));
  if (account.role === "admin") return "平台管理员";
  if (account.role === "student") return `学员 ${studentName(account)}`;
  return "外部账户";
}

function taskTitle(taskId) {
  const target = String(taskId ?? "").toLowerCase();
  const task = state.view?.tasks.find((item) => String(item.id).toLowerCase() === target);
  return task ? task.title : shortHash(String(taskId ?? ""));
}

function rewardName(rewardId) {
  const target = String(rewardId ?? "").toLowerCase();
  const reward = state.view?.rewards.find((item) => String(item.id).toLowerCase() === target);
  return reward ? reward.name : shortHash(String(rewardId ?? ""));
}

function errorText(error) {
  const candidates = [
    error?.reason,
    error?.info?.error?.message,
    error?.error?.reason,
    error?.shortMessage,
    error?.message,
  ];
  let raw = "";
  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim()) {
      raw = candidate;
      break;
    }
  }
  if (!raw) return "未知错误";
  raw = raw.replace(/^execution reverted:\s*/i, "").replace(/^"|"$/g, "").trim();
  const translated = REVERT_TRANSLATIONS[raw];
  return translated ? `${translated}（${raw}）` : raw;
}

function setStatus(message, kind = "info") {
  const iconName = kind === "ok" ? "check-circle" : kind === "error" ? "alert" : "info";
  elements.status.className = `notice ${kind}`;
  elements.statusIcon.replaceChildren(icon(iconName, 16));
  elements.statusText.textContent = message;
}

function showToast(message) {
  if (!elements.toast) return;
  elements.toast.textContent = message;
  elements.toast.classList.add("show");
  window.clearTimeout(state.toastTimer);
  state.toastTimer = window.setTimeout(() => elements.toast.classList.remove("show"), 1800);
}

function legacyCopy(text) {
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.append(area);
  area.select();
  const ok = document.execCommand("copy");
  area.remove();
  if (!ok) throw new Error("copy failed");
}

async function copyText(text, button) {
  if (!text) return;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      legacyCopy(text);
    }
    showToast("已复制到剪贴板");
    if (button) {
      button.classList.add("is-copied");
      window.setTimeout(() => button.classList.remove("is-copied"), 1200);
    }
  } catch {
    showToast("复制失败，请手动选择文本复制");
  }
}

function makeCopyButton(text, { className = "copy-mini", label = "复制", title = "复制", showLabel = false } = {}) {
  const button = h(
    "button",
    { type: "button", class: className, title, "aria-label": title, "data-always-enabled": "true" },
    icon("copy", 13),
    showLabel ? h("span", {}, label) : null,
  );
  button.addEventListener("click", () => copyText(text, button));
  return button;
}

function hashInline(fullHash, { copy = true } = {}) {
  const value = String(fullHash ?? "");
  const span = h("span", { class: "hash-inline", title: value }, h("code", {}, shortHash(value)));
  if (copy && value) span.append(makeCopyButton(value, { title: "复制完整 Hash" }));
  return span;
}

function emptyState({ iconName = "inbox", title, desc, tone = "" }) {
  return h(
    "div",
    { class: "empty-state" },
    h("span", { class: `empty-icon ${tone}`.trim() }, icon(iconName, 20)),
    h("div", { class: "empty-title" }, title),
    desc ? h("div", { class: "empty-desc" }, desc) : null,
  );
}

function skeletonRow() {
  return h(
    "div",
    { class: "skeleton-row" },
    h("span", { class: "skeleton sk-avatar" }),
    h(
      "div",
      { class: "skeleton-lines" },
      h("span", { class: "skeleton sk-line w-55" }),
      h("span", { class: "skeleton sk-line w-35" }),
    ),
  );
}

function skeletonStatCard() {
  return h(
    "div",
    { class: "stat-card skeleton-card" },
    h("span", { class: "skeleton sk-line w-40" }),
    h("span", { class: "skeleton sk-value" }),
    h("span", { class: "skeleton sk-line w-55" }),
  );
}

function fillSkeleton(container, count) {
  if (!container) return;
  container.replaceChildren(...Array.from({ length: count }, skeletonRow));
}

function statCard({ iconName, label, value, unit = "", foot = "", accent = false }) {
  return h(
    "div",
    { class: `stat-card${accent ? " accent" : ""}` },
    h(
      "div",
      { class: "stat-top" },
      h("span", { class: "stat-icon" }, icon(iconName, 17)),
      h("span", { class: "stat-label" }, label),
    ),
    h(
      "div",
      { class: "stat-value" },
      String(value),
      unit ? h("span", { class: "stat-unit" }, unit) : null,
    ),
    foot ? h("div", { class: "stat-foot" }, foot) : null,
  );
}

function setTxPending(label, account, phase, hash) {
  elements.transactionStatus.hidden = false;
  elements.transactionStatus.className = "tx-banner pending";
  const detail =
    phase === "signing"
      ? `${account.label} · 正在等待本地账户签名并发送交易`
      : `交易 ${shortHash(hash)} 已发送 · 等待区块确认`;
  elements.transactionStatus.replaceChildren(
    h("span", { class: "tx-icon" }, h("span", { class: "spinner", "aria-hidden": "true" })),
    h(
      "div",
      { class: "tx-body" },
      h("div", { class: "tx-title" }, `${label} · 处理中`),
      h("div", { class: "tx-sub" }, detail),
    ),
  );
}

function setTxSuccess(label, account, receipt) {
  elements.transactionStatus.hidden = false;
  elements.transactionStatus.className = "tx-banner ok";
  elements.transactionStatus.replaceChildren(
    h("span", { class: "tx-icon" }, icon("check-circle", 18)),
    h(
      "div",
      { class: "tx-body" },
      h("div", { class: "tx-title" }, `${label}成功`),
      h("div", { class: "tx-sub" }, `${account.label} · 区块 #${receipt.blockNumber} · 链上状态已同步`),
    ),
    h(
      "div",
      { class: "tx-hash-wrap" },
      h("span", { class: "tx-label" }, "TX"),
      h("code", { title: receipt.hash }, shortHash(receipt.hash)),
      makeCopyButton(receipt.hash, { className: "tx-copy", title: "复制交易哈希" }),
    ),
  );
}

function setTxError(label, message) {
  elements.transactionStatus.hidden = false;
  elements.transactionStatus.className = "tx-banner error";
  elements.transactionStatus.replaceChildren(
    h("span", { class: "tx-icon" }, icon("alert", 18)),
    h(
      "div",
      { class: "tx-body" },
      h("div", { class: "tx-title" }, `${label}失败`),
      h("div", { class: "tx-sub" }, `${message} · 未产生链上状态变更`),
    ),
  );
}

function clearTxBanner() {
  elements.transactionStatus.hidden = true;
  elements.transactionStatus.replaceChildren();
}

const FORM_INPUTS = [
  "taskId",
  "taskTitle",
  "taskReward",
  "rewardId",
  "rewardName",
  "rewardCost",
];

function updateControls() {
  const ready =
    !state.busy &&
    !state.loading &&
    Boolean(state.write) &&
    state.view?.selectedAccount.index === state.selectedIndex;

  document.querySelectorAll("button").forEach((button) => {
    if (button === elements.refreshBtn) {
      button.disabled = state.busy;
      if (button.classList) button.classList.toggle("is-spinning", state.loading && !state.busy);
      return;
    }
    const dataset = button.dataset || {};
    if (dataset.alwaysEnabled === "true") {
      button.disabled = false;
      return;
    }
    if (dataset.locked === "true") {
      button.disabled = true;
      return;
    }
    button.disabled = !ready;
  });

  elements.accountSelect.disabled = state.busy;
  for (const key of FORM_INPUTS) {
    const input = elements[key];
    if (input) input.disabled = !ready;
  }
}

async function runTx(label, action, triggerButton) {
  if (
    state.busy ||
    state.loading ||
    !state.write ||
    state.view?.selectedAccount.index !== state.selectedIndex
  ) {
    return;
  }
  state.busy = true;
  const writer = state.write;
  const account = state.view.selectedAccount;
  document.body.classList.add("is-busy");
  if (triggerButton) triggerButton.classList.add("is-loading");
  updateControls();
  try {
    let receipt;
    try {
      setTxPending(label, account, "signing");
      const tx = await action(writer);
      setTxPending(label, account, "mining", tx.hash);
      receipt = await tx.wait();
    } catch (error) {
      setTxError(label, errorText(error));
      return;
    }

    // Keep the confirmed receipt visible independently of subsequent reads.
    setTxSuccess(label, account, receipt);
    try {
      if (await refresh()) {
        setStatus("交易已确认，链上状态已同步。", "ok");
      }
    } catch (error) {
      setStatus(
        `交易已确认，但状态读取失败：${errorText(error)}。请点击“刷新状态”，无需重复提交交易。`,
        "error",
      );
    }
  } finally {
    state.busy = false;
    document.body.classList.remove("is-busy");
    if (triggerButton) triggerButton.classList.remove("is-loading");
    updateControls();
  }
}

function applyRoleVisibility(role) {
  const normalized = role === "admin" || role === "student" ? role : "outsider";
  const effective = normalized === "outsider" ? "guest" : normalized;
  document.querySelectorAll("[data-role-panel]").forEach((panel) => {
    if (!panel.dataset) return;
    panel.hidden = panel.dataset.rolePanel !== effective;
  });
  elements.permPanel.hidden = normalized === "admin";
}

function updateHeader(account, view) {
  const meta = ROLE_META[account.role] ?? ROLE_META.outsider;
  elements.pageEyebrow.textContent = meta.eyebrow;
  elements.pageTitle.textContent = meta.title;
  elements.pageSubtitle.textContent = meta.subtitle;

  elements.roleAvatar.className = `avatar role-${account.role}`;
  elements.roleAvatar.textContent = accountAvatarText(account);
  elements.roleName.textContent = accountDisplayName(account);
  elements.roleBadge.className = `role-tag role-${account.role}`;
  elements.roleBadge.textContent = roleLabel(account.role);
  elements.roleAddress.textContent = view ? shortAddress(account.address) : "正在读取…";
  elements.roleAddress.title = account.address;

  elements.accountAvatar.className = `avatar role-${account.role}`;
  elements.accountAvatar.textContent = accountAvatarText(account);
}

function renderBootSkeleton() {
  elements.pageEyebrow.textContent = "LEARNCHAIN WORKSPACE";
  elements.pageTitle.textContent = "正在同步链上数据…";
  elements.pageSubtitle.textContent = "连接本地 Hardhat 节点并读取学习积分合约状态。";
  elements.roleName.textContent = "正在连接…";
  elements.roleBadge.className = "role-tag";
  elements.roleBadge.textContent = "同步中";
  elements.roleAddress.textContent = "—";
  applyRoleVisibility("student");
  renderLoadingState("student");
}

function clearRoleContentExcept(role) {
  if (role !== "student") {
    elements.tasks.replaceChildren();
    elements.rewards.replaceChildren();
    elements.redemptionHistory.replaceChildren();
  }
  if (role !== "admin") {
    elements.pendingList.replaceChildren();
    elements.adminTasksList.replaceChildren();
    elements.adminRewardsList.replaceChildren();
  }
  if (role !== "outsider") {
    elements.guestTasksList.replaceChildren();
    elements.guestRewardsList.replaceChildren();
  }
}

function renderLoadingState(role) {
  clearRoleContentExcept(role);
  elements.overviewStats.replaceChildren(...Array.from({ length: 4 }, skeletonStatCard));
  elements.explorerSummary.textContent = "正在读取合约事件…";
  elements.explorerBlock.textContent = "—";
  fillSkeleton(elements.events, 4);

  if (role === "student") {
    fillSkeleton(elements.tasks, 3);
    fillSkeleton(elements.rewards, 2);
    fillSkeleton(elements.redemptionHistory, 2);
    elements.studentTaskProgress.textContent = "同步中…";
    elements.studentBalanceChip.textContent = "同步中…";
    elements.studentProgressFill.style.width = "0%";
    elements.studentProgressLabel.textContent = "—";
    elements.studentProgressTrack.setAttribute("aria-valuenow", "0");
  } else if (role === "admin") {
    fillSkeleton(elements.pendingList, 2);
    fillSkeleton(elements.adminTasksList, 2);
    fillSkeleton(elements.adminRewardsList, 2);
    elements.adminPendingChip.textContent = "同步中…";
    elements.adminTaskChip.textContent = "同步中…";
    elements.adminRewardChip.textContent = "同步中…";
  } else {
    fillSkeleton(elements.guestTasksList, 2);
    fillSkeleton(elements.guestRewardsList, 2);
    elements.guestTaskChip.textContent = "同步中…";
    elements.guestRewardChip.textContent = "同步中…";
  }
}

function renderFailure(message) {
  const block = emptyState({
    iconName: "alert",
    title: "链上数据读取失败",
    desc: `${message}。请确认本地 Hardhat 节点正在运行，然后点击右上角刷新。`,
    tone: "danger",
  });
  const containers = [
    elements.tasks,
    elements.rewards,
    elements.redemptionHistory,
    elements.pendingList,
    elements.adminTasksList,
    elements.adminRewardsList,
    elements.guestTasksList,
    elements.guestRewardsList,
  ];
  for (const container of containers) {
    if (container) container.replaceChildren(block.cloneNode(true));
  }
  elements.overviewStats.replaceChildren(
    statCard({ iconName: "alert", label: "连接状态", value: "离线", foot: "无法读取链上数据" }),
  );
  elements.events.replaceChildren(
    h(
      "div",
      { class: "explorer-empty" },
      icon("alert", 22),
      h("div", {}, "无法读取链上活动"),
      h("p", {}, message),
    ),
  );
  elements.explorerSummary.textContent = "事件读取失败";
  elements.explorerBlock.textContent = "—";
}

function renderStats(view) {
  const role = view.selectedAccount.role;
  let cards;
  if (role === "student") {
    const affordable = view.rewards.filter((reward) => view.balance >= reward.cost).length;
    cards = [
      statCard({
        iconName: "coins",
        label: "可用积分",
        value: formatPoints(view.balance),
        unit: "分",
        foot: affordable ? `可兑换 ${affordable} 项奖励` : "完成任务积累积分后即可兑换",
        accent: true,
      }),
      statCard({
        iconName: "check-circle",
        label: "已完成任务",
        value: `${view.student.completedCount} / ${view.tasks.length}`,
        foot: `共 ${view.tasks.length} 项学习任务`,
      }),
      statCard({
        iconName: "clock",
        label: "待审核提交",
        value: String(view.student.pendingCount),
        unit: "项",
        foot: view.student.pendingCount ? "等待管理员核验" : "暂无待审核提交",
      }),
      statCard({
        iconName: "gift",
        label: "已兑换奖励",
        value: String(view.redemptions.length),
        unit: "次",
        foot: view.redemptions.length ? "来自链上兑换记录" : "还没有兑换记录",
      }),
    ];
  } else if (role === "admin") {
    cards = [
      statCard({
        iconName: "inbox",
        label: "待审核提交",
        value: String(view.pendingItems.length),
        unit: "项",
        foot: view.pendingItems.length ? "需要管理员核验处理" : "所有提交已处理完毕",
        accent: true,
      }),
      statCard({
        iconName: "layers",
        label: "学习任务",
        value: String(view.tasks.length),
        unit: "项",
        foot: "已发布的学习任务",
      }),
      statCard({
        iconName: "gift",
        label: "兑换奖励",
        value: String(view.rewards.length),
        unit: "项",
        foot: "当前可兑换奖励目录",
      }),
      statCard({
        iconName: "award",
        label: "累计发放积分",
        value: formatPoints(view.stats.issuedPoints),
        unit: "分",
        foot: `共 ${view.stats.grantCount} 笔发放 · ${view.stats.totalRedemptions} 次兑换`,
      }),
    ];
  } else {
    cards = [
      statCard({
        iconName: "eye",
        label: "访问权限",
        value: "只读",
        foot: "当前账户无链上操作权限",
        accent: true,
      }),
      statCard({
        iconName: "layers",
        label: "学习任务",
        value: String(view.tasks.length),
        unit: "项",
        foot: "可查看学员完成状态",
      }),
      statCard({
        iconName: "gift",
        label: "兑换奖励",
        value: String(view.rewards.length),
        unit: "项",
        foot: "可查看兑换成本与次数",
      }),
      statCard({
        iconName: "activity",
        label: "链上事件",
        value: String(view.events.length),
        unit: "条",
        foot: `最新区块 #${view.latestBlock ?? "—"}`,
      }),
    ];
  }
  elements.overviewStats.replaceChildren(...cards);
}

function renderStudentTasks(view) {
  const selectedKey = view.selectedAddress.toLowerCase();
  const total = view.tasks.length;
  const completed = view.student.completedCount;
  const pct = total ? Math.round((completed / total) * 100) : 0;

  elements.studentTaskProgress.textContent = `已完成 ${completed} / ${total}`;
  elements.studentProgressFill.style.width = `${pct}%`;
  elements.studentProgressLabel.textContent = total ? `${pct}%` : "暂无任务";
  elements.studentProgressTrack.setAttribute("aria-valuenow", String(pct));
  elements.studentProgressTrack.setAttribute("aria-valuemax", "100");

  if (!view.tasks.length) {
    elements.tasks.replaceChildren(
      emptyState({
        iconName: "book-open",
        title: "暂无学习任务",
        desc: "管理员发布学习任务后，会显示在这里供你提交完成凭证。",
      }),
    );
    return;
  }

  const rows = view.tasks.map((task) => {
    const info = task.statuses[selectedKey] ?? { status: "idle" };
    const meta = STATUS_META[info.status] ?? STATUS_META.idle;
    const head = h(
      "div",
      { class: "task-row-head" },
      h(
        "div",
        { class: "task-title-group" },
        h("span", { class: "task-icon" }, icon("book-open", 18)),
        h(
          "div",
          { class: "task-title-block" },
          h("h3", { class: "task-title" }, task.title),
          h(
            "div",
            { class: "task-sub" },
            h("span", {}, "任务编号"),
            hashInline(task.id),
            h("span", { class: "dot-sep" }, "·"),
            h("span", {}, "管理员核验后发放积分"),
          ),
        ),
      ),
      h(
        "div",
        { class: "task-badges" },
        h("span", { class: "points-chip" }, `+${formatPoints(task.reward)}`, h("small", {}, "积分")),
        h("span", { class: `status-pill tone-${meta.tone}` }, icon(meta.icon, 12), meta.label),
      ),
    );

    const body = h("div", { class: "task-body" });
    if (info.status === "pending") {
      body.append(
        h(
          "div",
          { class: "callout pending" },
          h("span", { class: "callout-icon" }, icon("clock", 15)),
          h(
            "div",
            { class: "callout-body" },
            h("div", { class: "callout-title" }, "等待管理员核验"),
            h(
              "div",
              { class: "callout-sub" },
              h("span", {}, "凭证哈希"),
              hashInline(info.proofHash),
              info.submissionEvent
                ? h("span", { class: "callout-sep" }, `· 提交于区块 #${info.submissionEvent.blockNumber}`)
                : null,
            ),
          ),
        ),
      );
    } else if (info.status === "approved") {
      body.append(
        h(
          "div",
          { class: "callout success" },
          h("span", { class: "callout-icon" }, icon("check-circle", 15)),
          h(
            "div",
            { class: "callout-body" },
            h("div", { class: "callout-title" }, "任务已完成，积分已到账"),
            h(
              "div",
              { class: "callout-sub" },
              `已发放 ${formatPoints(task.reward)} 积分，完成记录已写入链上。`,
            ),
          ),
        ),
      );
    } else {
      if (info.status === "rejected") {
        const reason = info.rejection?.reason || "凭证未通过核验";
        body.append(
          h(
            "div",
            { class: "callout danger" },
            h("span", { class: "callout-icon" }, icon("alert", 15)),
            h(
              "div",
              { class: "callout-body" },
              h("div", { class: "callout-title" }, "上次提交未通过核验"),
              h("div", { class: "callout-sub" }, `驳回原因：${reason}。你可以修改凭证说明后重新提交。`),
            ),
          ),
        );
      } else {
        body.append(
          h(
            "p",
            { class: "task-desc" },
            "尚未提交学习凭证。完成学习任务后填写说明并提交，由管理员核验后发放积分。",
          ),
        );
      }

      const proofInput = h("input", {
        type: "text",
        maxlength: "120",
        placeholder:
          info.status === "rejected"
            ? "填写新的学习凭证说明（可选，将重新生成凭证哈希）"
            : "填写学习凭证说明（可选，将生成链上凭证哈希）",
        "aria-label": `任务 ${task.title} 的学习凭证说明`,
      });
      const submitLabel = info.status === "rejected" ? "重新提交凭证" : "提交完成凭证";
      const submitBtn = h(
        "button",
        {
          type: "button",
          class: "btn btn-primary",
          onclick: (event) => {
            const description = proofInput.value.trim();
            const proofHash = description
              ? ethers.id(description)
              : ethers.id(`${task.id}:${view.selectedAddress}:${Date.now()}`);
            runTx(
              info.status === "rejected" ? "重新提交凭证" : "提交任务凭证",
              (writer) => writer.submitCompletion(task.id, proofHash),
              event.currentTarget,
            );
          },
        },
        icon("send", 15),
        submitLabel,
      );

      body.append(
        h(
          "div",
          { class: "proof-form" },
          h(
            "div",
            { class: "input-wrap" },
            h("span", { class: "input-icon" }, icon("hash", 15)),
            proofInput,
          ),
          submitBtn,
        ),
        h("p", { class: "field-hint" }, "同一学员对同一任务只能获得一次积分；提交后由管理员核验。"),
      );
    }

    return h("article", { class: `task-row task-${info.status}` }, head, body);
  });

  elements.tasks.replaceChildren(...rows);
}

function renderStudentRewards(view) {
  const selectedKey = view.selectedAddress.toLowerCase();
  elements.studentBalanceChip.textContent = `可用 ${formatPoints(view.balance)} 分`;
  elements.studentBalanceChip.className = "meta-chip mint";

  if (!view.rewards.length) {
    elements.rewards.replaceChildren(
      emptyState({
        iconName: "gift",
        title: "暂无兑换奖励",
        desc: "管理员发布兑换奖励后会显示在这里。",
      }),
    );
    return;
  }

  const rows = view.rewards.map((reward) => {
    const ownCount = reward.counts[selectedKey] ?? 0n;
    const enough = view.balance >= reward.cost;
    const remaining = enough ? 0n : reward.cost - view.balance;
    const rawPct = reward.cost > 0n ? Number((view.balance * 100n) / reward.cost) : 0;
    const pct = Math.max(0, Math.min(100, rawPct));

    const affordLine = enough
      ? h("span", { class: "status-pill tone-approved" }, icon("check-circle", 12), "可兑换")
      : h("span", { class: "status-pill tone-pending" }, icon("clock", 12), `还差 ${formatPoints(remaining)} 分`);

    const actions = enough
      ? h(
          "div",
          { class: "reward-actions" },
          h(
            "button",
            {
              type: "button",
              class: "btn btn-primary",
              onclick: (event) =>
                runTx("兑换奖励", (writer) => writer.redeemPoints(reward.id), event.currentTarget),
            },
            icon("gift", 15),
            "立即兑换",
          ),
        )
      : h(
          "div",
          { class: "reward-actions is-insufficient" },
          h(
            "button",
            { type: "button", class: "btn btn-outline", disabled: true },
            icon("lock", 14),
            "积分不足",
          ),
          h(
            "button",
            {
              type: "button",
              class: "link-btn",
              title: "向合约发起兑换交易，验证余额不足时会被拒绝",
              onclick: (event) =>
                runTx("兑换奖励", (writer) => writer.redeemPoints(reward.id), event.currentTarget),
            },
            "验证合约拒绝",
          ),
        );

    return h(
      "article",
      { class: `reward-row ${enough ? "is-affordable" : "is-insufficient"}` },
      h(
        "div",
        { class: "reward-head" },
        h("span", { class: "reward-icon" }, icon("ticket", 18)),
        h(
          "div",
          { class: "reward-info" },
          h("div", { class: "reward-name" }, reward.name),
          h(
            "div",
            { class: "reward-meta" },
            h("span", {}, `已兑换 ${formatPoints(ownCount)} 次`),
            h("span", { class: "dot-sep" }, "·"),
            h("span", {}, "编号"),
            hashInline(reward.id),
          ),
        ),
        h(
          "div",
          { class: "reward-cost" },
          h("strong", {}, formatPoints(reward.cost)),
          h("span", {}, "积分"),
        ),
      ),
      h(
        "div",
        { class: "reward-afford" },
        affordLine,
        h(
          "span",
          { class: "reward-balance-note" },
          `余额 ${formatPoints(view.balance)} / ${formatPoints(reward.cost)}`,
        ),
      ),
      h(
        "div",
        { class: "reward-meter", "aria-hidden": "true" },
        h("span", { style: { width: `${pct}%` } }),
      ),
      actions,
    );
  });

  elements.rewards.replaceChildren(...rows);
}

function renderStudentHistory(view) {
  if (!view.redemptions.length) {
    elements.redemptionHistory.replaceChildren(
      h(
        "div",
        { class: "history-empty" },
        h("span", { class: "history-empty-icon" }, icon("ticket", 15)),
        h(
          "div",
          {},
          h("strong", {}, "还没有兑换记录"),
          h("span", {}, "完成任务获得积分后，就可以在这里看到你的兑换记录。"),
        ),
      ),
    );
    return;
  }

  const shown = view.redemptions.slice(0, 4);
  const items = shown.map((record) => {
    const target = String(record.rewardId).toLowerCase();
    const reward = view.rewards.find((item) => String(item.id).toLowerCase() === target);
    const name = reward ? reward.name : shortHash(String(record.rewardId));
    return h(
      "div",
      { class: "history-item" },
      h("span", { class: "history-icon" }, icon("gift", 15)),
      h(
        "div",
        { class: "history-main" },
        h("div", { class: "history-name" }, name),
        h(
          "div",
          { class: "history-meta" },
          `扣除 ${formatPoints(record.cost)} 积分 · ${formatDateTime(record.timestamp)}`,
        ),
      ),
      h("span", { class: "history-cost" }, `-${formatPoints(record.cost)}`),
    );
  });
  if (view.redemptions.length > shown.length) {
    items.push(
      h(
        "div",
        { class: "history-more" },
        `共 ${view.redemptions.length} 条兑换记录，仅显示最近 ${shown.length} 条。`,
      ),
    );
  }
  elements.redemptionHistory.replaceChildren(...items);
}

function renderTaskManagement(container, view) {
  if (!view.tasks.length) {
    container.replaceChildren(
      emptyState({
        iconName: "layers",
        title: "暂无学习任务",
        desc: "管理员发布学习任务后会显示在这里。",
      }),
    );
    return;
  }

  const rows = view.tasks.map((task) => {
    const statuses = state.config.students.map((student) => {
      const info = task.statuses[student.address.toLowerCase()] ?? { status: "idle" };
      const meta = STATUS_META[info.status] ?? STATUS_META.idle;
      return h(
        "span",
        { class: "person-status" },
        h("span", { class: `avatar xs role-${student.role}` }, accountAvatarText(student)),
        h("span", { class: "person-name" }, studentName(student)),
        h("span", { class: `status-pill sm tone-${meta.tone}` }, icon(meta.icon, 11), meta.label),
      );
    });
    const completed = state.config.students.filter(
      (student) => task.statuses[student.address.toLowerCase()]?.status === "approved",
    ).length;

    return h(
      "article",
      { class: "manage-row" },
      h(
        "div",
        { class: "manage-head" },
        h(
          "div",
          { class: "manage-main" },
          h("span", { class: "task-icon sm" }, icon("book-open", 16)),
          h(
            "div",
            { class: "manage-title-block" },
            h("div", { class: "manage-title" }, task.title),
            h("div", { class: "manage-meta" }, h("span", {}, "编号"), hashInline(task.id)),
          ),
        ),
        h(
          "div",
          { class: "manage-side" },
          h("span", { class: "points-chip" }, `+${formatPoints(task.reward)}`, h("small", {}, "积分")),
          h("span", { class: "meta-chip" }, `已完成 ${completed} / ${state.config.students.length}`),
        ),
      ),
      h("div", { class: "person-status-list" }, statuses),
    );
  });

  container.replaceChildren(...rows);
}

function renderRewardCatalog(container, view) {
  if (!view.rewards.length) {
    container.replaceChildren(
      emptyState({
        iconName: "gift",
        title: "暂无兑换奖励",
        desc: "管理员发布兑换奖励后会显示在这里。",
      }),
    );
    return;
  }

  const rows = view.rewards.map((reward) => {
    const counts = state.config.students.map((student) => {
      const count = reward.counts[student.address.toLowerCase()] ?? 0n;
      return h(
        "span",
        { class: "count-chip" },
        h("span", { class: `avatar xs role-${student.role}` }, accountAvatarText(student)),
        `${studentName(student)} 已兑 ${formatPoints(count)} 次`,
      );
    });
    const total = state.config.students.reduce(
      (sum, student) => sum + (reward.counts[student.address.toLowerCase()] ?? 0n),
      0n,
    );

    return h(
      "article",
      { class: "reward-row catalog-row" },
      h(
        "div",
        { class: "reward-head" },
        h("span", { class: "reward-icon" }, icon("gift", 18)),
        h(
          "div",
          { class: "reward-info" },
          h("div", { class: "reward-name" }, reward.name),
          h(
            "div",
            { class: "reward-meta" },
            h("span", {}, `累计兑换 ${formatPoints(total)} 次`),
            h("span", { class: "dot-sep" }, "·"),
            h("span", {}, "编号"),
            hashInline(reward.id),
          ),
        ),
        h(
          "div",
          { class: "reward-cost" },
          h("strong", {}, formatPoints(reward.cost)),
          h("span", {}, "积分"),
        ),
      ),
      h("div", { class: "count-list" }, counts),
    );
  });

  container.replaceChildren(...rows);
}

function renderAdmin(view) {
  const pending = view.pendingItems;
  elements.adminPendingChip.textContent = pending.length ? `待处理 ${pending.length} 项` : "全部已处理";
  elements.adminPendingChip.className = `meta-chip ${pending.length ? "amber" : "mint"}`;
  elements.adminTaskChip.textContent = `共 ${view.tasks.length} 项`;
  elements.adminRewardChip.textContent = `共 ${view.rewards.length} 项`;

  if (!pending.length) {
    elements.pendingList.replaceChildren(
      emptyState({
        iconName: "check-circle",
        title: "全部审核完毕",
        desc: "当前没有等待核验的学习凭证。学员提交后会出现在这里。",
        tone: "success",
      }),
    );
  } else {
    const items = pending.map((item) => {
      const student = item.student;
      const info = item.info;
      const studentLabel = accountDisplayName(student);
      const submittedBlock = info.submissionEvent?.blockNumber;

      return h(
        "article",
        { class: "review-item" },
        h(
          "div",
          { class: "review-left" },
          h("span", { class: `avatar sm role-${student.role}` }, accountAvatarText(student)),
          h(
            "div",
            { class: "review-info" },
            h(
              "div",
              { class: "review-title" },
              h("strong", {}, studentLabel),
              h("span", { class: "review-verb" }, "提交了"),
              h("span", {}, `「${item.task.title}」`),
            ),
            h(
              "div",
              { class: "review-meta" },
              h("span", {}, "凭证"),
              hashInline(info.proofHash),
              submittedBlock !== undefined
                ? h("span", { class: "review-block" }, `提交于区块 #${submittedBlock}`)
                : null,
            ),
          ),
        ),
        h(
          "div",
          { class: "review-right" },
          h("span", { class: "points-chip" }, `+${formatPoints(item.task.reward)}`, h("small", {}, "积分")),
          h(
            "div",
            { class: "review-actions" },
            h(
              "button",
              {
                type: "button",
                class: "btn btn-primary btn-sm",
                onclick: (event) =>
                  runTx(
                    `确认发放（${studentLabel}）`,
                    (writer) => writer.grantPoints(student.address, item.task.id),
                    event.currentTarget,
                  ),
              },
              icon("check", 14),
              "通过并发放",
            ),
            h(
              "button",
              {
                type: "button",
                class: "btn btn-danger-soft btn-sm",
                onclick: (event) =>
                  runTx(
                    `驳回提交（${studentLabel}）`,
                    (writer) => writer.rejectSubmission(student.address, item.task.id, "凭证未通过核验"),
                    event.currentTarget,
                  ),
              },
              icon("x", 14),
              "驳回",
            ),
          ),
        ),
      );
    });
    elements.pendingList.replaceChildren(...items);
  }

  renderTaskManagement(elements.adminTasksList, view);
  renderRewardCatalog(elements.adminRewardsList, view);
}

function renderGuest(view) {
  elements.guestTaskChip.textContent = `共 ${view.tasks.length} 项`;
  elements.guestRewardChip.textContent = `共 ${view.rewards.length} 项`;
  renderTaskManagement(elements.guestTasksList, view);
  renderRewardCatalog(elements.guestRewardsList, view);
}

function renderPermDemo(view) {
  const role = view.selectedAccount.role;
  if (role === "admin") {
    elements.permPanel.hidden = true;
    return;
  }
  elements.permPanel.hidden = false;
  elements.permDesc.textContent =
    role === "student"
      ? "当前以学员身份操作。尝试执行管理员操作时，合约的权限校验会直接拒绝，且不会修改任何链上状态。"
      : "当前为只读访客。尝试创建任务将被合约权限校验拒绝，可用来观察链上 revert 原因。";
}

function describeEvent(name, args) {
  switch (name) {
    case "TaskCreated":
      return `任务「${args.title}」已发布，完成可奖励 ${formatPoints(args.reward)} 积分。`;
    case "RewardCreated":
      return `奖励「${args.name}」已上架，兑换需要 ${formatPoints(args.cost)} 积分。`;
    case "SubmissionRecorded":
      return `${addressLabel(args.student)} 提交了任务「${taskTitle(args.taskId)}」的学习凭证，等待管理员核验。`;
    case "SubmissionRejected":
      return `${addressLabel(args.student)} 的任务「${taskTitle(args.taskId)}」被驳回：${args.reason}。`;
    case "PointsGranted":
      return `${addressLabel(args.student)} 完成任务「${taskTitle(args.taskId)}」，获得 ${formatPoints(args.amount)} 积分，当前余额 ${formatPoints(args.newBalance)} 积分。`;
    case "PointsRedeemed":
      return `${addressLabel(args.student)} 兑换「${rewardName(args.rewardId)}」，扣除 ${formatPoints(args.cost)} 积分，剩余 ${formatPoints(args.newBalance)} 积分（第 ${formatPoints(args.redemptionCount)} 次兑换）。`;
    default:
      return name;
  }
}

function buildEventRow(event) {
  const meta = EVENT_META[event.name] ?? { category: "other", label: event.name, icon: "activity", tone: "task" };
  const key = `${event.txHash}:${event.logIndex}`;
  const expanded = state.expandedEvents.has(key);
  const time = formatClock(event.timestamp);
  const fullTime = formatFullDateTime(event.timestamp);

  const fullBlock = h(
    "div",
    { class: "event-hash-full", hidden: !expanded },
    h("span", { class: "full-label" }, "完整交易哈希"),
    h("code", {}, event.txHash),
  );

  const copyBtn = h(
    "button",
    { type: "button", class: "explorer-btn", title: "复制完整交易哈希", "data-always-enabled": "true" },
    icon("copy", 12),
    h("span", {}, "复制"),
  );
  copyBtn.addEventListener("click", () => copyText(event.txHash, copyBtn));

  const expandBtn = h(
    "button",
    {
      type: "button",
      class: "explorer-btn",
      title: "查看或收起完整交易哈希",
      "aria-expanded": expanded ? "true" : "false",
      "data-always-enabled": "true",
    },
    icon(expanded ? "eye-off" : "eye", 12),
    h("span", {}, expanded ? "收起 Hash" : "完整 Hash"),
  );
  expandBtn.addEventListener("click", () => {
    const next = !state.expandedEvents.has(key);
    if (next) state.expandedEvents.add(key);
    else state.expandedEvents.delete(key);
    fullBlock.hidden = !next;
    expandBtn.replaceChildren(
      icon(next ? "eye-off" : "eye", 12),
      h("span", {}, next ? "收起 Hash" : "完整 Hash"),
    );
    expandBtn.setAttribute("aria-expanded", next ? "true" : "false");
  });

  return h(
    "article",
    { class: `event-row ev-${meta.tone}` },
    h("div", { class: "event-rail" }, h("span", { class: "event-node" }, icon(meta.icon, 15))),
    h(
      "div",
      { class: "event-content" },
      h(
        "div",
        { class: "event-heading" },
        h("span", { class: "event-type" }, meta.label),
        h("span", { class: "event-method" }, event.name),
        h("span", { class: "event-block" }, `区块 #${event.blockNumber}`),
        time ? h("span", { class: "event-time", title: fullTime }, time) : null,
      ),
      h("p", { class: "event-desc" }, describeEvent(event.name, event.args)),
      h(
        "div",
        { class: "event-tx-row" },
        h("span", { class: "tx-label" }, "TX"),
        h("code", { class: "event-tx-hash", title: event.txHash }, shortHash(event.txHash)),
        copyBtn,
        expandBtn,
      ),
      fullBlock,
    ),
  );
}

function renderEvents() {
  const view = state.view;
  if (!view) return;

  const filter = state.eventFilter;
  const allEvents = view.events ?? [];
  const filtered =
    filter === "all"
      ? allEvents
      : allEvents.filter((event) => EVENT_META[event.name]?.category === filter);

  elements.filterTabs.forEach((tab) => {
    const active = tab.dataset.eventFilter === filter;
    tab.classList.toggle("is-active", active);
    tab.setAttribute("aria-selected", active ? "true" : "false");
  });
  elements.explorerSummary.textContent = view.eventsError
    ? "事件读取失败"
    : `共 ${allEvents.length} 条链上事件${filter === "all" ? "" : ` · 当前筛选 ${filtered.length} 条`}`;
  elements.explorerBlock.textContent = view.latestBlock === null || view.latestBlock === undefined ? "—" : `#${view.latestBlock}`;

  if (view.eventsError) {
    elements.events.replaceChildren(
      h(
        "div",
        { class: "explorer-empty" },
        icon("alert", 22),
        h("div", {}, "无法读取链上活动"),
        h("p", {}, view.eventsError),
      ),
    );
    return;
  }

  if (!filtered.length) {
    elements.events.replaceChildren(
      h(
        "div",
        { class: "explorer-empty" },
        icon("activity", 22),
        h("div", {}, allEvents.length ? "该分类下暂无事件" : "暂无链上事件"),
        h(
          "p",
          {},
          allEvents.length
            ? "切换其他筛选条件查看完整的链上活动。"
            : "发布任务、提交凭证或兑换奖励后，交易记录会显示在这里。",
        ),
      ),
    );
    return;
  }

  elements.events.replaceChildren(...filtered.map(buildEventRow));
}

async function loadEvents(contract) {
  const fromBlock = state.config.blockNumber ?? 0;
  try {
    const filters = [
      contract.filters.TaskCreated(),
      contract.filters.RewardCreated(),
      contract.filters.SubmissionRecorded(),
      contract.filters.SubmissionRejected(),
      contract.filters.PointsGranted(),
      contract.filters.PointsRedeemed(),
    ];
    const [logGroups, latestBlock] = await Promise.all([
      Promise.all(filters.map((filter) => contract.queryFilter(filter, fromBlock, "latest"))),
      state.provider?.getBlockNumber ? state.provider.getBlockNumber() : Promise.resolve(null),
    ]);
    const parsed = [];
    for (const log of logGroups.flat()) {
      try {
        const event = contract.interface.parseLog(log);
        if (!event) continue;
        parsed.push({
          name: event.name,
          args: event.args,
          blockNumber: log.blockNumber,
          logIndex: Number(log.index ?? 0),
          txHash: log.transactionHash,
        });
      } catch {
        // Ignore unrelated or unparseable logs.
      }
    }
    const missingBlocks = [...new Set(parsed.map((event) => event.blockNumber))].filter(
      (blockNumber) => !state.blockTimes.has(blockNumber),
    );
    if (state.provider?.getBlock) {
      await Promise.all(
        missingBlocks.map(async (blockNumber) => {
          try {
            const block = await state.provider.getBlock(blockNumber);
            if (block) state.blockTimes.set(blockNumber, Number(block.timestamp));
          } catch {
            // Timestamp is optional display data.
          }
        }),
      );
    }
    for (const event of parsed) {
      event.timestamp = state.blockTimes.get(event.blockNumber) ?? null;
    }
    return { events: parsed, latestBlock, error: null };
  } catch (error) {
    return { events: [], latestBlock: null, error: errorText(error) };
  }
}

async function refresh() {
  const contract = state.read;
  if (!contract || !state.config) return false;

  const version = ++state.refreshVersion;
  const selectedAccount =
    state.config.accounts.find((account) => account.index === state.selectedIndex) ??
    state.config.accounts[0];
  const selectedAddress = selectedAccount.address;
  const isCurrent = () =>
    version === state.refreshVersion && selectedAccount.index === state.selectedIndex;

  state.loading = true;
  state.view = null;
  state.write = null;
  updateHeader(selectedAccount, null);
  applyRoleVisibility(selectedAccount.role);
  renderLoadingState(selectedAccount.role);
  updateControls();

  try {
    const [taskIds, rewardIds, admin, eventResult] = await Promise.all([
      contract.getTaskIds(),
      contract.getRewardIds(),
      contract.admin(),
      loadEvents(contract),
    ]);
    if (!isCurrent()) return false;

    const eventsAsc = [...eventResult.events].sort(
      (a, b) => a.blockNumber - b.blockNumber || a.logIndex - b.logIndex,
    );
    const eventsDesc = [...eventResult.events].sort(
      (a, b) => b.blockNumber - a.blockNumber || b.logIndex - a.logIndex,
    );

    const rejections = new Map();
    const latestSubmissions = new Map();
    for (const event of eventsAsc) {
      if (event.args?.student === undefined || event.args?.taskId === undefined) continue;
      const key = `${String(event.args.student).toLowerCase()}:${String(event.args.taskId).toLowerCase()}`;
      if (event.name === "SubmissionRecorded") {
        rejections.delete(key);
        latestSubmissions.set(key, {
          blockNumber: event.blockNumber,
          txHash: event.txHash,
          logIndex: event.logIndex,
        });
      } else if (event.name === "SubmissionRejected") {
        rejections.set(key, {
          reason: event.args.reason,
          blockNumber: event.blockNumber,
          txHash: event.txHash,
        });
      } else if (event.name === "PointsGranted") {
        rejections.delete(key);
      }
    }

    const tasks = [];
    for (const taskId of taskIds) {
      const [title, reward] = await contract.tasks(taskId);
      if (!isCurrent()) return false;
      const submissions = {};
      for (const student of state.config.students) {
        const [proofHash, submitted, approved] = await contract.getSubmission(student.address, taskId);
        submissions[student.address.toLowerCase()] = { proofHash, submitted, approved };
      }
      tasks.push({ id: taskId, title, reward, submissions });
    }
    if (!isCurrent()) return false;

    for (const task of tasks) {
      task.statuses = {};
      const taskKey = String(task.id).toLowerCase();
      for (const student of state.config.students) {
        const studentKey = student.address.toLowerCase();
        const key = `${studentKey}:${taskKey}`;
        const raw = task.submissions[studentKey];
        const rejection = rejections.get(key);
        let status = "idle";
        if (raw.approved) status = "approved";
        else if (raw.submitted) status = "pending";
        else if (rejection) status = "rejected";
        task.statuses[studentKey] = {
          status,
          proofHash: raw.proofHash,
          submitted: raw.submitted,
          approved: raw.approved,
          rejection: rejection ?? null,
          submissionEvent: latestSubmissions.get(key) ?? null,
        };
      }
    }

    const rewards = [];
    for (const rewardId of rewardIds) {
      const [name, cost] = await contract.rewards(rewardId);
      if (!isCurrent()) return false;
      const counts = {};
      for (const student of state.config.students) {
        counts[student.address.toLowerCase()] = await contract.getRedemptionCount(
          student.address,
          rewardId,
        );
      }
      rewards.push({ id: rewardId, name, cost, counts });
    }

    const balance = await contract.getBalance(selectedAddress);
    const rawHistory = await contract.getRedemptions(selectedAddress);
    if (!isCurrent()) return false;

    const redemptions = rawHistory
      .map((record) => ({
        rewardId: record.rewardId ?? record[0],
        cost: record.cost ?? record[1],
        timestamp: record.timestamp ?? record[2],
      }))
      .reverse();

    const selectedKey = selectedAddress.toLowerCase();
    const pendingItems = [];
    for (const task of tasks) {
      for (const student of state.config.students) {
        const info = task.statuses[student.address.toLowerCase()];
        if (info?.status === "pending") pendingItems.push({ task, student, info });
      }
    }

    const studentStatuses = tasks.map((task) => task.statuses[selectedKey]?.status ?? "idle");
    const grantEvents = eventResult.events.filter((event) => event.name === "PointsGranted");
    const redeemEvents = eventResult.events.filter((event) => event.name === "PointsRedeemed");
    const issuedPoints = grantEvents.reduce((sum, event) => sum + BigInt(event.args.amount), 0n);
    const totalRedeemedPoints = redeemEvents.reduce((sum, event) => sum + BigInt(event.args.cost), 0n);

    state.view = {
      tasks,
      rewards,
      balance,
      selectedAccount,
      selectedAddress,
      admin,
      events: eventsDesc,
      latestBlock: eventResult.latestBlock,
      eventsError: eventResult.error,
      pendingItems,
      redemptions,
      stats: {
        issuedPoints,
        grantCount: grantEvents.length,
        totalRedemptions: redeemEvents.length,
        totalRedeemedPoints,
      },
      student: {
        completedCount: studentStatuses.filter((status) => status === "approved").length,
        pendingCount: studentStatuses.filter((status) => status === "pending").length,
        rejectedCount: studentStatuses.filter((status) => status === "rejected").length,
      },
    };
    state.write = contract.connect(state.signers.get(selectedAccount.index));
    render();
    return isCurrent();
  } catch (error) {
    if (!isCurrent()) return false;
    state.view = null;
    state.write = null;
    renderFailure(errorText(error));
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
  const role = view.selectedAccount.role;
  applyRoleVisibility(role);
  clearRoleContentExcept(role);
  updateHeader(view.selectedAccount, view);
  renderStats(view);
  if (role === "student") {
    renderStudentTasks(view);
    renderStudentRewards(view);
    renderStudentHistory(view);
  } else if (role === "admin") {
    renderAdmin(view);
  } else {
    renderGuest(view);
  }
  renderPermDemo(view);
  renderEvents();
  updateControls();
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

function clearInvalid(input) {
  if (!input) return;
  input.classList.remove("is-invalid");
  input.removeAttribute("aria-invalid");
}

function flagInvalid(input, message) {
  clearInvalid(input);
  if (input) {
    input.classList.add("is-invalid");
    input.setAttribute("aria-invalid", "true");
    input.focus();
  }
  setStatus(message, "error");
}

function switchAdminTab(tab) {
  state.adminTab = tab === "reward" ? "reward" : "task";
  elements.adminTabButtons.forEach((button) => {
    const active = button.dataset.adminTab === state.adminTab;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-selected", active ? "true" : "false");
  });
  elements.createTaskForm.hidden = state.adminTab !== "task";
  elements.createRewardForm.hidden = state.adminTab !== "reward";
}

function bindEvents() {
  elements.accountSelect.addEventListener("change", async () => {
    if (state.busy) {
      elements.accountSelect.value = String(state.selectedIndex);
      return;
    }
    const nextIndex = Number(elements.accountSelect.value);
    if (!Number.isFinite(nextIndex)) return;
    state.selectedIndex = nextIndex;
    clearTxBanner();
    const account = state.config.accounts.find((item) => item.index === state.selectedIndex);
    setStatus(`正在切换为 ${account ? accountDisplayName(account) : "所选账户"}…`, "info");
    try {
      if (await refresh()) {
        setStatus(
          `当前操作账户：${accountDisplayName(account)}（${shortAddress(account.address)}）`,
          "ok",
        );
      }
    } catch (error) {
      setStatus(`切换账户失败：${errorText(error)}`, "error");
    }
  });

  elements.refreshBtn.addEventListener("click", async () => {
    if (state.busy) return;
    setStatus("正在重新读取链上状态…", "info");
    try {
      if (await refresh()) setStatus("已重新读取链上状态。", "ok");
    } catch (error) {
      setStatus(`刷新失败：${errorText(error)}`, "error");
    }
  });

  elements.copyRoleAddressBtn.addEventListener("click", () => {
    const account = state.config?.accounts.find((item) => item.index === state.selectedIndex);
    if (account) copyText(account.address, elements.copyRoleAddressBtn);
  });

  elements.copyContractBtn.addEventListener("click", () => {
    const address = state.config?.address || elements.contractAddress.textContent;
    if (address && address !== "—") copyText(address, elements.copyContractBtn);
  });

  elements.adminTabButtons.forEach((button) => {
    button.addEventListener("click", () => switchAdminTab(button.dataset.adminTab));
  });

  elements.filterTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      state.eventFilter = tab.dataset.eventFilter || "all";
      if (state.view) renderEvents();
    });
  });

  elements.permTestBtn.addEventListener("click", (event) => {
    const rawId = `UNAUTH-${Date.now()}`;
    runTx(
      "权限验证",
      (writer) => writer.createTask(ethers.id(rawId), "越权测试任务", 1n),
      event.currentTarget,
    );
  });

  for (const key of FORM_INPUTS) {
    const input = elements[key];
    if (input) input.addEventListener("input", () => clearInvalid(input));
  }

  elements.createTaskForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const rawId = elements.taskId.value.trim();
    const title = elements.taskTitle.value.trim();
    if (!title) {
      flagInvalid(elements.taskTitle, "发布学习任务失败：请填写任务名称。");
      return;
    }
    if (!rawId) {
      flagInvalid(elements.taskId, "发布学习任务失败：请填写任务编号。");
      return;
    }
    let reward;
    try {
      reward = parsePositiveInteger(elements.taskReward.value.trim(), "奖励积分");
    } catch (error) {
      flagInvalid(elements.taskReward, `发布学习任务失败：${error.message}`);
      return;
    }
    const submitter =
      event.submitter ?? elements.createTaskForm.querySelector('button[type="submit"]');
    await runTx(
      "发布学习任务",
      (writer) => writer.createTask(ethers.id(rawId), title, reward),
      submitter,
    );
  });

  elements.createRewardForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const rawId = elements.rewardId.value.trim();
    const name = elements.rewardName.value.trim();
    if (!name) {
      flagInvalid(elements.rewardName, "发布兑换奖励失败：请填写奖励名称。");
      return;
    }
    if (!rawId) {
      flagInvalid(elements.rewardId, "发布兑换奖励失败：请填写奖励编号。");
      return;
    }
    let cost;
    try {
      cost = parsePositiveInteger(elements.rewardCost.value.trim(), "兑换积分");
    } catch (error) {
      flagInvalid(elements.rewardCost, `发布兑换奖励失败：${error.message}`);
      return;
    }
    const submitter =
      event.submitter ?? elements.createRewardForm.querySelector('button[type="submit"]');
    await runTx(
      "发布兑换奖励",
      (writer) => writer.createReward(ethers.id(rawId), name, cost),
      submitter,
    );
  });
}

async function init() {
  hydrateIcons();
  bindEvents();
  switchAdminTab("task");
  renderBootSkeleton();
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

    elements.contractAddress.textContent = config.address;
    elements.contractAddress.title = config.address;
    elements.accountSelect.replaceChildren(
      ...config.accounts.map((account) => {
        const option = document.createElement("option");
        option.value = String(account.index);
        option.textContent = `${accountDisplayName(account)} · ${shortAddress(account.address)}`;
        return option;
      }),
    );
    elements.accountSelect.value = String(state.selectedIndex);

    if (await refresh()) {
      setStatus(
        "已连接本地 Hardhat 节点，链上状态已同步。切换顶部账户可体验学员、管理员与访客视角。",
        "ok",
      );
    }
  } catch (error) {
    renderFailure(errorText(error));
    setStatus(
      `初始化失败：${errorText(error)}。请确认已通过 npm run web 或启动脚本运行演示服务。`,
      "error",
    );
  }
}

init();
