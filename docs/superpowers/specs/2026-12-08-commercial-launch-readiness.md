# 语宠闯关 · 国内商用冷启动筹备 Spec（阶段 2：首批赠送 VIP 版）

- **日期**：2026-12-08
- **状态**：待执行（SDD Spec）
- **业务定位**：面向**国内家长与学生**启动商用冷启动——产品保持清晰付费定位（不做“永久免费软件”），首批种子学员通过**专属 VIP 兑换码**直接获赠限时 VIP（如 30/90 天），以 0 支付资质门槛跑通「拉新 → 绑定留存 → 家长口碑 → 后续收费续费」闭环。
- **前置基线**：
  - 全年龄段与家长体验整改（Batches A–D 共 13 项）已 100% 完成；
  - `npm.cmd test` 97/97 通过、`lint` / `tsc` / `build`（28 路由）全绿；CodeGraph 144 文件 / 2,474 节点 / 6,186 边。

---

## 1. 商用冷启动核心策略与范围裁剪

| 模块 | 本阶段做什么（聚焦冷启动高 ROI） | 明确延后（有稳定付费后再做） |
|---|---|---|
| **商业化与首批赠礼** | **VIP 兑换码系统 + 会员到期时间**（支持“单次一码”与“限量通用活动码”，内置价格锚点权益页；游客领取前引导绑定正式账号，沉淀可触达用户） | 微信/支付宝官方直连支付（需个体户/企业执照与商户审核，待种子转化验证后再接入） |
| **国内语音稳定性** | **离线预生成静态音频 + 成本/防刷锁死**（高频词与主线台词离线生成 `.mp3` 零月费秒播；在线 `/api/tts` 需登录且限流、设磁盘上限、可切换国内商用/开源 TTS） | 复杂多云付费按量计费集群 |
| **公网安全与不丢档** | 统一 API 限流 + 生产 `JWT_SECRET` 强校验 + `/api/health` + **数据库每日自动备份脚本** | 大型分布式风控与重型监控平台 |
| **国内合规与家长信任** | 《用户协议》《隐私政策》《儿童个人信息保护说明》+ ICP 备案号配置 + 修改密码 & 一键注销账号 + 家长每日护眼时长提醒 + 种子用户反馈入口 | 短信验证码（需企业短信签名资质） |
| **内容厚度** | 优先服务最扎实的校内/考级主力线（小学/KET/初中/PET/高中 1,000–3,811 词）；可选批补齐 `ielts` 至 2,500+ 词（不阻塞首批发布） | 全站美术重画（保持现已验证通过的分龄底图与立绘，后续按预算迭代） |

---

## 2. 整改需求明细（按执行批次）

### Batch E（P0 · 公网防刷、国内语音零月费稳态与数据不丢）

#### E1. 公网安全底线（统一限流 + 生产密钥强校验 + 健康检查）
- **根因定位**：[auth.ts](file:///d:/games/EnglishGame/src/lib/auth.ts#L7-L9) 在生产环境仍允许默认 `JWT_SECRET`；`/api/auth/guest`、`/api/auth/login`、`/api/auth/register`、`/api/tts`、`/api/asr` 缺少速率限制，公网易被刷瘫。
- **方案**：
  1. 新增 `src/lib/rateLimit.ts`（滑动窗口限流，超限返回 `429` 与 `Retry-After`），接入登录/注册/游客/TTS/ASR/兑换码接口；
  2. `src/lib/auth.ts` 在 `NODE_ENV === "production"` 时强制校验 `JWT_SECRET`（未配置、`< 32` 位或仍为默认值直接报错阻断启动）；
  3. 新增 `GET /api/health`（检测 DB 连通性与运行状态，不泄露任何配置或路径）；
  4. 新增数据库自动备份脚本 `scripts/backup-db.mjs`（支持 PostgreSQL `pg_dump` / SQLite 安全热备，保留近 14 天滚动备份）。

#### E2. 国内语音零月费稳态方案（离线预生成 + 鉴权防刷 + 缓存上限 + 可插拔 TTS）
- **根因定位**：[api/tts/route.ts](file:///d:/games/EnglishGame/src/app/api/tts/route.ts) 未登录即可调用任意文本且依赖实时联网 `edge_tts`（国内服务器偶发超时 HTTP 500），`.cache/tts` 无容量上限。
- **方案**：
  1. `GET /api/tts` 接入登录校验与限流（未登录拒绝合成任意文本；预置静态音频 `public/audio/voices/` 保持正常播放），为 `.cache/tts` 增加磁盘容量上限清理（默认 `TTS_CACHE_MAX_MB=512`）；
  2. 抽出 `src/lib/ttsProvider.ts`，支持 `TTS_PROVIDER` 切换（`local_open` 开源免费自托管 / `volcengine` / `aliyun` / `azure` / `edge` 兜底），优先命中预生成静态音频；
  3. 新增离线预生成脚本 `scripts/pregenerate-tts.ts`，支持按课程分批把核心词库与主线台词离线合成静态 `.mp3`，实现上线后 **0 增量语音费、0 网络超时**。

---

### Batch F（P0/P1 · 首批赠送 VIP 兑换码体系与价格锚点）

#### F1. VIP 兑换码模型、核销接口与批量发码脚本
- **方案**（增量 Prisma 迁移，SQLite / PostgreSQL 双兼容，严禁破坏性 `db push`）：
  1. `User` 表增量新增 `membershipExpiresAt DateTime?`（与现有 `membershipTier` 兼容：有效期内视为 `vip`，到期自动平滑回退 `free`）；`getCurrentUser()` 与 `ensureActiveCourse()` 统一走 `isActiveVip(user)` 判断；
  2. 新增 `VipRedeemCode` 与 `VipRedeemLog` 模型：
     - 支持**单次专属码**（`maxUses = 1`，发给单个种子家长）与**限量活动码**（如 `maxUses = 100`，发到群里先到先得防羊毛党）；
     - 字段含 `code @unique`、`batchLabel`（如“首批创始体验官”）、`durationDays`（如 30/90 天）、`maxUses`、`usedCount`、`expiresAt`、`disabled`；
  3. 新增 `POST /api/vip/redeem`（需登录；**游客调用时返回清晰引导先一键绑定账号再领 VIP**，把首批流量沉淀为正式账号；事务内原子扣减 `usedCount`、防同一用户重复领同批次、顺延 `membershipExpiresAt` 并写入 `VipRedeemLog`）；
  4. 新增运营脚本 `scripts/vip-codes.ts`：命令行 1 秒批量生成兑换码、导出发码清单、查看已核销人数与活跃留存统计。

#### F2. VIP 权益展示页（`/pricing`）与 `/profile` 兑换入口
- **方案**：
  1. 新增 `/pricing` 页面（并在 `/profile` 顶部与课程锁弹窗提供直达入口）：
     - 清晰展示**标准付费价锚点**（例如月卡/季卡/年卡说明与免费/VIP 权益对比），明确标注「当前开放首批创始学员通道 · 凭邀请码免费领取限时 VIP」；
     - 内置**输入兑换码一键激活**表单（支持 URL 参数 `/pricing?code=XXX` 自动填充，方便直接把带码链接发给家长）；
     - 展示当前会员状态、VIP 到期日期与「创始体验官」标识，以及可配置的客服/家长反馈渠道文案（`NEXT_PUBLIC_SUPPORT_CONTACT`，如微信客服号/反馈入口）。

---

### Batch G（P1 · 国内合规底线、账号生命周期与家长护眼守护）

#### G1. 国内法律合规页与注册勾选
- **方案**：
  1. 新增 `/legal/terms`（用户协议）、`/legal/privacy`（隐私政策）、`/legal/children-privacy`（儿童个人信息保护规则与家长须知）；
  2. 首页 `/`、`/login`、`/register`（注册强制勾选同意协议）与 `/profile` 底部统一展示合规链接与可配置 ICP 备案号（`NEXT_PUBLIC_ICP_RECORD`）。

#### G2. 修改密码与合规账号注销
- **方案**：
  1. 新增 `POST /api/auth/password/change`（已登录验证原密码后修改新密码）；
  2. 新增 `DELETE /api/auth/account`（正式账号验证密码、游客账号二次确认，单事务彻底删除该用户全部学习/宠物/订单关联记录并清除会话 Cookie）；
  3. 在 `/profile` 账号安全区提供「修改密码」「导出学习备份」「注销账号」入口。

#### G3. 家长每日护眼时长上限与温和提醒
- **方案**：
  - 在设置与 `/profile` 提供家长可选的「每日护眼提醒时长」（关闭 / 15 / 20 / 30 分钟）；
  - 结合当日 `StudySession` 累计时长，在 `/play` 结算弹窗出现时温和提醒孩子休息（不粗暴打断答题中状态），家长可通过简单算术验证延时 10 分钟。

---

### Batch H（P2 · 可选增强：雅思大词库扩充与 `/eg` 线上发布验收）

#### H1. 扩充 `ielts` 课程至 2,500–3,500+ 真实考纲词库（可选，按需开启）
- 新增 `data/words/ielts.json`（含音标、释义、例句与真实 `topic`），通过幂等 `npm.cmd run db:sync` 增量同步（不覆盖已有进度、严禁 250–300 词上限）；若首批只主推小学/初中/高中，可先在选课界面标明真实词数后置执行。

#### H2. 生产 `/eg` 发布前冒烟验收
- 核对 `.next/standalone` 静态资源与 `public/` 同步、非破坏性数据库迁移、`/eg/api/health` 返回 200、带 `/eg` 前缀全链路冒烟无 4xx/5xx。

---

## 3. 工程底线（由 AI 自主执行，无需用户重复提醒）

- 开始前读 [.qoder/repowiki/zh/content/主页.md](file:///d:/games/EnglishGame/.qoder/repowiki/zh/content/主页.md)，查依赖用 `codegraph`；
- 顺手将 `package.json` 的 `test` 脚本升级为自动扫描 `src/**/*.test.ts`；
- 仅维护单份台账 `.superpowers/sdd/2026-12-08-commercial-launch-readiness/progress.md`，不拆零碎小报告文件；
- 安全/限流/兑换码/TTS/注销等核心逻辑必配单测；每个 Batch 结束统一跑全量 `npm.cmd test`、`lint`、`tsc` 与 Playwright E2E（真实过标题页与过场、0 破图、0 fallback、0 非预期 4xx/5xx、0 pageerror）；
- 严禁破坏性数据库 `push` / `seed`，严禁泄露密钥；收尾跑 OCR 自查、`npm.cmd run build`、同步 CodeGraph 与 Repo Wiki。
