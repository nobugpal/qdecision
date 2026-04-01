# Qdecision 功能说明

## 产品目标

Qdecision 是一个本地运行的中文决策网站，面向表达能力弱、问题模糊、容易在大选择前卡住的用户。

系统目标不是“陪聊”，而是尽快把一个模糊问题收敛成：

- 一句主判断
- 一句有记忆点的 Closing Line
- 三条差异清晰的未来路径
- 一组默认折叠的深度细节

## 核心流程

### 1. 首页 `/`

- 用户输入一句自然语言问题
- 首页首屏只保留主标题、输入框、CTA 和示例问题
- 提供 3 个模板化起手标签，帮助不知道怎么开口的用户直接填入半结构化句式
- 页面内置示例问题，支持一键填充
- 顶部设置按钮支持切换 provider、快速模型和深度模型
- 如果输入更像聊天记录、命令回显或调试片段，会直接提示用户改写成一句待决策问题
- 支持轮播式 placeholder
- 提供默认折叠的“它怎么工作”说明区，不占首屏
- 点击“立刻推演”后不会停在首页等待，而是进入一个带阶段文案的过渡理解页
- 过渡页会先展示原问题回显、关键变量标签拆解和结构化进度状态
- 过渡页提供“我想改一下问题”入口，允许用户在正式追问前纠偏
- 启动后创建服务端 session，并自然过渡到追问页

### 2. 追问页 `/analyze?sessionId=...`

- 每次只展示一个关键问题
- 移动端强调“一屏一问”，并用底部操作区承接继续动作
- 问题类型支持：
  - `single`
  - `multi`
  - `text`
- 单选题支持自动进入下一题
- 提供“为什么要问这个”和“不知道怎么答”辅助入口
- “不知道怎么答”支持：
  - 给一个参考答案
  - 解释这题在确认什么
  - 用“暂时不确定”先跳过
- 移动端把“为什么要问这个”折叠成轻量说明，降低信息密度
- 追问顶部新增即时摘要卡和进度条，减少“还要多久”的不确定感
- 进度条会同步提示“当前判断清晰度”和“再回答这一题会推进什么”
- 本地保存草稿，避免刷新后丢失
- `mode=retry` 时会在原会话上重新提交答案并覆盖旧结果

### 3. 结果页 `/result/[sessionId]`

- 首先加载 session
- 如果还没有 quick card，自动请求 `/api/decision/quick`
- 如果 quick card 已有但 full report 未生成，自动请求 `/api/decision/full`
- 如果 full 生成失败，不会整页白屏，而是保留现有内容并允许重试
- 页面主结构收敛成单列叙事流：
  - 主判断
  - Closing Line
  - 为什么这样判断
  - 第一行动
  - 判断边界
  - Future path tree
  - 可展开细节
  - Feedback
- `Future path tree` 会明确区分推荐路径、保守路径和高风险路径，并给出每条路径的第一步
- `nextAction` 不再作为主模块展示，而是被折叠进细节区
- `Bias Check / 真正卡点 / 推演依据` 不再拆成多个主卡片，而是进入 accordion
- `Follow Through / 继续推演 / 改语气` 不再占据主结果页链路
- 主结果页增加显式的“重新校准判断”与“压缩成一句提醒”入口

### 4. 历史页 `/history`

- 列出最近会话
- 只显示当前浏览器 owner 下的会话，不再读取全局共享历史
- 展示原始问题、摘要、更新时间、语气偏好
- 展示本地复盘提醒状态
- 支持回看结果
- 支持回到追问页改条件重推演

## 服务端 Pipeline

### 1. `classify`

- 使用当前 session 绑定的 `fastModel`
- provider 可为 `ollama` 或 `openai`
- 输出结构化分类 JSON
- 如果模型失败，走本地关键词 fallback

### 2. `questions`

- 使用当前 session 绑定的 `fastModel`
- provider 可为 `ollama` 或 `openai`
- 生成 2 到 4 个关键问题
- 最多允许 1 个开放题
- 如果模型失败，走本地模板池 fallback

### 3. `quick`

- 使用当前 session 绑定的 `fastModel`
- provider 可为 `ollama` 或 `openai`
- 输出：
  - `quickTilt`
  - `coreConflict`
  - `immediateAction`
- 如果模型失败，走本地快速卡模板 fallback

### 4. `full`

- 使用当前 session 绑定的 `deepModel`
- provider 可为 `ollama` 或 `openai`
- 输出完整结构化报告
- 如果模型失败，走本地基础报告 fallback

### 5. `personalize`

- 使用当前 session 绑定的 `deepModel`
- provider 可为 `ollama` 或 `openai`
- 按语气偏好润色完整报告
- 如果模型失败，走本地语气改写 fallback

## 已做的健壮性处理

- 所有 LLM 结构化输出都通过 Zod 校验
- 结构错误时会自动发起一次 JSON 修复请求
- 结构化输出进入 schema 前会做本地归一化，减少无效 fallback
- 所有关键 API 都区分 `400 / 404 / 500`
- session 不存在时返回 `404`
- `start` 阶段会拒绝聊天记录、命令回显、协议调试片段这类非决策输入，避免生成牛头不对马嘴的追问
- 提交答案时会校验：
  - questionId 是否存在
  - required 问题是否都已填写
  - `single/multi/text` 类型是否匹配
  - 选择题答案是否落在合法选项里
- 追问页防止单选自动前进和手动点击导致重复提交
- 结果页在生成失败时支持重试，不会直接丢掉已有 quick card
- 追问页提交后会预热 `quick/full`，减少结果页等待空窗

## 数据持久化

- 使用 Prisma 7 + SQLite
- `DecisionSession` 保存：
  - 原始问题
  - 语气偏好
  - provider + fastModel + deepModel
  - 分类结果
  - 追问
  - 答案
  - quick card
  - full report
  - telemetry
- `Feedback` 保存用户对结果的评价

## 日志与排错

- 服务端会把 API、pipeline、Ollama / OpenAI 请求和结构化解析失败写入 `logs/qdecision/server.jsonl`
- 每个 API 响应都带 `x-request-id`
- 当前日志默认记录截断后的 prompt 和响应摘要，方便对照具体失败阶段
- 详细调试方式见 [DEBUGGING.md](./DEBUGGING.md)

## 产品升级摘要

- 首页从多卡片工具页压缩成单主任务入口
- 首页补上模板化起手，降低首次输入阻力
- 启动过渡页从普通 loading 改成“推演启动仪式”
- 启动过渡页加入问题纠偏入口
- 追问页改成更明确的移动端单屏结构，减少手机端认知负担
- 追问页进一步降低输入负担，优先点选，减少开放题压力
- 结果页从双栏报告页改成单列裁决流，主内容只保留判断、记忆点、理由和未来路径
- 结果页重新引入行动层和判断边界，让结果更可执行也更可信
- 深层分析全部收进折叠层，减少首屏冗余
- 顶部技术状态从用户视野移除，不再干扰普通用户

## 环境要求

- Node.js 22+
- 本地 Ollama 或 OpenAI API
- SQLite 文件库由应用自动创建，不需要额外数据库服务

默认模型：

- `glm-4.7-flash:latest`
- `qwen3.5:35b`

## 已知限制

- 当前默认是单机 SQLite，不适合多用户并发写入场景
- 反馈目前只支持单次评分，不做幂等去重
- 历史页默认只拉当前 owner 下最近 24 条记录
- 旧会话如果创建于 owner 隔离上线前且 `ownerId` 为空，不会再出现在历史页，需显式迁移归属
- 当前 OpenAI 模型列表默认来自 `.env` 预设，不会在前端实时枚举 OpenAI 全量模型
- 当前首版只支持中文，不做国际化
