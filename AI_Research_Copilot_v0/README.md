# AI Research Copilot — v0.3 Core / v0.6 Experience Demo

当前仓库包含两层：

- **v0.3 可运行核心**：动态追问、Knowledge Card、Guardrail、Human Review、
  Evaluation 与 Offline Rules；
- **v0.6 高保真 Demo**：从 Research Setup 到 Guide、Participant Interview、
  Researcher Live View、Evidence、Insight 和 Report 的完整产品体验。

Demo 默认使用本地场景数据，不需要 API Key。所有后续 API 入口集中在
`static/api.js`，将 `useMocks` 改为 `false` 并配置 `baseUrl` 后即可逐步接入。

这不是语音壳，而是第一版可验证的 **Interview Intelligence**：

```text
Research Brief + Guide
          +
Approved Knowledge Cards
          +
Participant Answer
          ↓
Hybrid Retrieval → LLM Probe Planner → Guardrail
          ↓
Researcher Accept / Edit / Reject
          ↓
Evaluation Record + Bad Case
```

## 这一版能验证什么

- 同一个主问题下，模型会根据不同回答生成不同追问；
- 只有检索命中的 `approved` Knowledge Card 可以作为工程/产品依据；
- LLM 必须结构化返回：追问、信号、信息缺口、候选假设、Card ID 和简短理由；
- 未检索到的 Card 引用、诱导问题、双重问题和内部信息会被 Guardrail 拦截；
- 模型不可用或输出被拦截时自动回退到确定性追问，访谈不会中断；
- Researcher Live View 可以接受、修改或拒绝下一问；
- 每轮可按 Relevance / Depth / Neutrality / Grounding / Non-redundancy 评分；
- 访谈结束可下载 Evaluation JSON，直接形成 Golden Set / Bad Case 的原始输入。

## Mac 最快运行

### 真实 LLM 模式

在 VS Code 打开 `ai-research-copilot`，终端运行：

```bash
export OPENAI_API_KEY="你的 API key"
export AI_UX_LLM_MODEL="gpt-5.6-terra"
PYTHONPATH=src python3 -m ai_ux_core.web
```

然后打开：

```text
http://127.0.0.1:8000/
```

页面右上角显示 `LLM Live` 才代表真实模型已接入；否则显示
`Demo mode · API pending`。ChatGPT 订阅与 API key 是两套独立凭证；不要把
key 写进代码或上传 GitHub。

也可以双击 `START_MAC.command`：它会在本机临时询问 key，然后启动调试页面。

### 无 Key 的离线回退

```bash
PYTHONPATH=src python3 -m ai_ux_core.web
```

该模式可以体验所有 Demo 页面、状态推进和本地数据，也可以验证原有状态机与
安全回退，但不代表真实 AI、ASR 或企业数据能力。

## Demo walkthrough

建议按以下顺序演示：

1. `Overview` 查看研究项目与待办；
2. 打开 `Studies` → `Research setup`，编辑 Brief；
3. 生成并发布 `Interview guide`；
4. 复制 Participant Link，完成 consent、device check 与三轮访谈；
5. 回到 `Live interview`，接受、编辑或拒绝 AI Candidate Probe；
6. 在 `Evidence & insights` 审核 Evidence，并查看完整 Traceability；
7. 打开 `Research report`，直接编辑并检查引用；
8. 在 `Evaluations` 打开 Pipeline Lab，逐层查看 Transcript → Report；
9. 运行 Demo Check，验证 hard rules 通过且 LLM Judge 等待 provider；
10. 查看 `Knowledge` 与 Golden Set 占位。

Demo 状态保存在浏览器 `localStorage`，刷新不会丢失；清除站点数据可恢复初始场景。

## Research logic and Judge framework

研究方法、Prompt、Schema、Rubric 与代码规则已经分层：

```text
research_logic/
├── inbox/research_methodology.md
├── prompts/
├── rubrics/
├── schemas/
├── policies/
└── pipeline_v1.json
```

研究员的第一版内容写入：

```text
research_logic/inbox/research_methodology.md
```

可以直接用自然语言描述 Evidence、Tag、Theme、Insight、Report 和 Judge 标准，
以及正反案例，不需要先改写成 Prompt。

当前 Pipeline 包含 11 个可独立追踪的 Stage。Report Judge 之前固定执行 7 项
hard rules；Critical 失败会阻止 Judge 和发布。无 Analysis Provider 时，模型
Stage 明确返回 `waiting_for_provider`，不会伪装成 AI 结果。

## 推荐测试

主问题出现后，分别开始新会话输入：

```text
后面的菜经常冻住，但是门边饮料不够冷，而且塞满东西时更明显。
```

```text
每次做完饭会频繁开门，关上以后很久才重新变冷，门边还会有水珠。
```

```text
就是不太方便，但我暂时说不清具体哪里。
```

在 Researcher Live View 中检查：

1. 三次追问是否不同；
2. 是否只引用匹配的 Card；
3. 问题是否中性且只补一个信息缺口；
4. 修改追问后 Participant 当前问题是否同步变化；
5. 最终 Evaluation JSON 是否保留原始问题、修改版和评分。

## 测试

不需要 `pip install`，仍然只用 Python 标准库：

```bash
PYTHONPATH=src python3 -m unittest discover -s tests -v
```

## 配置

| 环境变量 | 默认值 | 用途 |
| --- | --- | --- |
| `OPENAI_API_KEY` / `AI_UX_LLM_API_KEY` | 无 | 模型凭证 |
| `AI_UX_LLM_MODEL` | `gpt-5.6-terra` | 模型 |
| `AI_UX_LLM_BASE_URL` | `https://api.openai.com/v1` | Responses API 地址 |
| `AI_UX_LLM_TIMEOUT_SECONDS` | `20` | 单次生成超时 |

`ProbeGenerator` 是独立接口。接 Bosch approved LLM 时，替换 adapter 或配置
兼容的 Responses endpoint 即可；Interview Orchestrator、Knowledge Cards、
Human Review 和 Evaluation schema 不需要改。

## API

| Method | Path | 用途 |
| --- | --- | --- |
| `GET` | `/api/health` | LLM / Offline 运行状态 |
| `GET` | `/api/study` | Research Brief 与 Guide |
| `POST` | `/api/sessions` | 创建访谈 |
| `GET` | `/api/sessions/{id}` | 当前问题与逐轮记录 |
| `POST` | `/api/sessions/{id}/answers` | 提交 final transcript，生成下一问 |
| `POST` | `/api/sessions/{id}/reviews` | 接受、修改或拒绝追问并评分 |
| `GET` | `/api/sessions/{id}/evaluation` | 导出可评估记录 |
| `GET` | `/api/evaluation-framework` | 查看 Pipeline 与所有版本化资产状态 |
| `POST` | `/api/evaluation-framework/validate` | 运行 Report hard validation |

## API integration points

前端 adapter 已预留以下能力：

- Study create / update；
- Guide generate / publish；
- Participant Link / consent；
- Session create / answer / review；
- Session analysis；
- Report generation。

当前 `static/api.js` 的 `baseUrl` 留空，`useMocks` 为 `true`。真实 API 接入后，
页面组件无需重做，只需用服务端响应替换本地 Demo state。

## 仍未做（真实能力）

- Streaming ASR 和浏览器麦克风；
- 真正分离的 Participant / Researcher 双端实时同步；
- 数据库持久化；
- 企业知识 Connector 和权限。
- 真实 Guide / Evidence / Insight / Report 模型调用；
- 生产级身份、审计、保留与删除；
- PPT / Word 文件生成。

推荐接入顺序：Main LLM → Live ASR → Persistence → Evidence / Insight →
Embedding / Connector。每个能力保持独立 adapter。
