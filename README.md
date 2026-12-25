# LearnChain · 学习积分与激励系统

区块链课程智能合约大作业，选题为课程参考场景 **02 学习积分与激励系统**。项目以青豆在线语言学习平台为背景，使用 Solidity 与 Hardhat 实现“学员提交学习凭证 → 管理员核验 / 驳回 → 发放积分 → 兑换奖励”的完整链上流程。

项目使用虚构学员、任务与模拟奖励，仅运行在本地 Hardhat 测试网络，不涉及真实资金、真实客户数据或商业敏感信息。

## 功能概览

| 功能 | 函数 | 权限 | 说明 |
| --- | --- | --- | --- |
| 创建学习任务 | `createTask(taskId, title, reward)` | 管理员 | 任务编号唯一，奖励积分为正整数 |
| 创建兑换奖励 | `createReward(rewardId, name, cost)` | 管理员 | 奖励编号唯一，兑换成本为正整数 |
| 提交完成凭证 | `submitCompletion(taskId, proofHash)` | 学员（调用者本人） | 每个学员对每个任务只能有一条待核验或已通过提交 |
| 确认完成并发放积分 | `grantPoints(student, taskId)` | 管理员 | 仅可为已提交且待核验的学员记录发放，同一任务不能重复发放 |
| 驳回完成凭证 | `rejectSubmission(student, taskId, reason)` | 管理员 | 驳回待核验提交并重置状态，学员可重新提交 |
| 兑换奖励 | `redeemPoints(rewardId)` | 学员（调用者本人） | 由合约读取奖励成本并扣减调用者积分，余额不足则拒绝 |
| 积分与记录查询 | `getBalance`、`hasCompleted`、`getSubmission`、`getRedemptions` 等 | 任何人 | 只读查询 |

其他视图函数：`tasks`、`rewards`、`getTaskIds`、`getRewardIds`、`taskCount`、`rewardCount`、`getRedemptionCount`、`admin`。

主要事件：

- `TaskCreated`、`RewardCreated`
- `SubmissionRecorded`、`SubmissionRejected`
- `PointsGranted`、`PointsRedeemed`

## 角色与业务规则

| 角色 | 说明 |
| --- | --- |
| 管理员 | 合约部署者（`admin`），模拟平台核验方，负责创建任务、创建奖励、核验并发放积分或驳回提交 |
| 学员 | 提交学习凭证哈希，使用自己的积分兑换奖励 |
| 外部查询者 | 只读查询链上任务、奖励、余额和事件 |

核心约束：

- 学员不能自行发放积分或创建任务；管理员不能绕过学员提交直接发放积分。
- 同一学员对同一任务最多获得一次积分奖励；不同学员可分别完成同一任务。
- 待核验提交不可重复提交；被驳回后可重新提交；已通过后不可再次提交或驳回。
- 兑换成本由合约存储的奖励信息决定，调用者不能指定扣分金额。
- 余额不足、奖励不存在、任务不存在、权限不足等失败操作均 revert，不改变状态。
- 兑换采用“余额足够即可重复兑换”的规则，每次扣分生成独立兑换记录。

> 管理员同时承担链下核验者角色，这是课程原型的简化假设，不将系统描述为完全去中心化。

## 链上链下划分

| 链上 | 链下 |
| --- | --- |
| 任务编号、标题、奖励积分 | 课程内容、作业内容、打卡材料 |
| 学员地址、学习凭证哈希、提交/核验状态 | 真实姓名、联系方式、学习证明材料原文 |
| 积分余额、奖励编号、兑换成本、兑换记录 | 管理员核验过程、奖励实际交付 |
| 权限校验、交易事件、兑换次数 | 可选网页展示文案 |

## 项目结构

```text
contracts/LearningPoints.sol          主合约
test/LearningPoints.ts                Hardhat + Mocha 自动化测试
test/Deployment.ts                    部署复用与状态保留回归测试
tests/web.test.mjs                     前端异步状态与交易反馈回归测试
ignition/modules/LearningPoints.ts    Hardhat Ignition 部署模块
scripts/demo.mjs                      命令行演示脚本
scripts/web-server.mjs                本地网页演示服务
scripts/lib/                          节点启动与合约部署辅助模块
web/                                  简单演示网页（原生 HTML/CSS/JS + ethers）
hardhat.config.ts                     Hardhat 3 配置（Solidity 0.8.34）
docs/project-requirements-and-proposal.md  需求分析与方案文档
启动积分演示.cmd / 运行命令行演示.cmd      Windows 快捷启动脚本
```

## 环境要求

- Node.js 22 或更高版本（本机已验证 Node.js 26.2.0）
- npm（Windows PowerShell 若禁止运行 `npm.ps1`，请使用 `npm.cmd`）
- 首次安装依赖和首次编译 Solidity 需要联网

## 快速开始

```powershell
# 安装依赖
npm.cmd install

# 编译并运行全部测试（23 个合约/部署用例 + 7 个前端用例）
npm.cmd test

# 单独运行前端回归测试（无需启动本地节点）
npm.cmd run test:web

# TypeScript 类型检查
npm.cmd run typecheck

# 命令行演示：自动启动本地 Hardhat 节点、部署新合约并执行完整流程
npm.cmd run demo

# 启动本地网页演示（http://127.0.0.1:4173）
npm.cmd run web
```

也可以直接双击 `启动积分演示.cmd` 或 `运行命令行演示.cmd`。网页服务仅监听 `127.0.0.1`，节点使用本地 Hardhat 测试链（chainId `31337`），停止服务可在启动窗口按 `Ctrl+C`。

## 网页演示操作说明

打开 `http://127.0.0.1:4173` 后，页面默认由服务端初始化两个学习任务和两个兑换奖励，不需要导入钱包或浏览器插件，直接使用 Hardhat 本地解锁账户：

| 账户 | 角色 | 用途 |
| --- | --- | --- |
| 账户 #0 | 管理员（平台核验） | 创建任务/奖励、确认发放、驳回提交 |
| 账户 #1 | 学员 Alice | 提交学习凭证、兑换奖励 |
| 账户 #2 | 学员 Bob | 提交学习凭证、验证多账户独立与重复领取限制 |
| 账户 #3 | 外部账户 | 验证非管理员权限拒绝 |

建议演示顺序：

1. 切换到 **Alice**，在任务卡片中填写学习凭证说明并点击“提交完成”。
2. 切换到 **管理员**，在待核验记录上点击“确认发放”；也可以点击“驳回”后再由学员重新提交。
3. 切换到 **Alice**，完成两个任务获得 150 分，兑换 120 分奖励后余额为 30 分；再次兑换会显示 `Insufficient points`。
4. 切换到 **Alice** 或 **外部账户** 尝试“创建任务”，合约会以 `Only admin` 拒绝，页面状态栏显示失败原因。
5. 页面下方“链上事件”实时展示 `TaskCreated`、`SubmissionRecorded`、`PointsGranted`、`PointsRedeemed` 等合约日志。

切换账户或读取状态期间，交易按钮会暂时禁用；交易发送到确认期间，账户切换也会禁用。交易结果独立显示完整交易编号；若交易已确认但后续读取失败，可点击“重新读取状态”，该按钮只读取数据，不会重新发送交易。

网页服务重启时，若原 Hardhat 节点仍在运行，会校验并复用已有合约，保留任务、积分和兑换记录。若同时停止并重新启动 Hardhat 节点，内存链状态会重置；`.demo/deployment.json` 仅记录部署位置，不是链数据备份。

## 使用 Hardhat Ignition 部署

先在一个终端启动本地节点：

```powershell
.\node_modules\.bin\hardhat.cmd node --hostname 127.0.0.1
```

再在另一个终端部署：

```powershell
.\node_modules\.bin\hardhat.cmd ignition deploy ignition/modules/LearningPoints.ts --network localhost
```

`npm.cmd run demo` 与 `npm.cmd run web` 会通过脚本自动检测或启动本地节点并直接部署合约，无需手动执行上述命令。

## 测试覆盖

`npm test` 依次运行 23 个 Hardhat/Mocha 用例和 7 个 Node.js 前端回归用例。

- `test/Deployment.ts`：覆盖重新加载后的同地址复用及业务数据保留、链上代码缺失/变化、管理员或链不匹配、RPC 读取失败时不重新部署。
- `tests/web.test.mjs`：使用 DOM/RPC 测试适配器模拟请求乱序、过期请求失败、读取失败重试、过期事件响应、确认后读取失败、交易期间锁定账户及重复提交、合约拒绝后的控件恢复；不依赖真实浏览器或网络时序。

`test/LearningPoints.ts` 共 17 个测试，覆盖：

- 部署者成为管理员。
- 任务创建成功、重复编号、零积分、空标题、非管理员拒绝。
- 学员提交凭证、重复提交拒绝、未知任务与零凭证拒绝、已完成任务再次提交拒绝。
- 管理员发放积分、事件与余额更新、重复发放拒绝、未提交发放拒绝、非管理员/零地址拒绝。
- 多学员分别完成同一任务，记录互不干扰。
- 管理员驳回待核验提交、被驳回后重新提交并发放。
- 奖励创建成功及非法输入、非管理员拒绝。
- 兑换扣分与兑换记录、积分恰好等于成本、余额不足/奖励不存在拒绝、失败后余额不变。
- 余额充足时重复兑换、多账户兑换互不影响。
- 完整演示流程：`100 + 50 - 120 = 30`。

## 局限与改进方向

- 管理员为单地址部署者，存在中心化信任；可扩展为多管理员或角色管理。
- 链下学习是否真实完成依赖管理员核验，合约只能保证凭证哈希与核验状态可追溯。
- 积分不可转让、不可提现，仅表示模拟平台内的兑换资格。
- 奖励实际交付、课程权益和用户身份信息保留在链下。
- 可扩展方向：任务/奖励下架、积分有效期、奖励库存或限兑、学员角色白名单、多管理员治理。
