# Qdecision 调试与日志

## 日志位置

- 默认目录：`logs/qdecision`
- 默认文件：`logs/qdecision/server.jsonl`
- 测试环境会写到：`/tmp/qdecision-logs/server.jsonl`

每一行都是一条 JSON 日志，适合直接 `tail`、`rg`、`jq` 过滤。

## 关键字段

- `timestamp`
- `level`
- `event`
- `requestId`
- `sessionId`
- `route`
- `stage`
- `data`

## 常见事件

- `api.request`
- `api.response`
- `api.error`
- `pipeline.start.begin`
- `pipeline.answer.complete`
- `pipeline.quick.complete`
- `pipeline.full.complete`
- `ollama.request`
- `ollama.response`
- `ollama.request_failed`
- `openai.request`
- `openai.response`
- `openai.request_failed`
- `llm.structured_parse_failed`
- `llm.structured_repair_success`

## 快速排查命令

查看最新 50 条日志：

```bash
tail -n 50 logs/qdecision/server.jsonl
```

只看某个会话：

```bash
rg '"sessionId":"YOUR_SESSION_ID"' logs/qdecision/server.jsonl
```

只看模型请求失败：

```bash
rg 'ollama.request_failed|ollama.http_error|openai.request_failed|openai.http_error|api.error' logs/qdecision/server.jsonl
```

## requestId 用法

所有 API 响应头都会带 `x-request-id`。

当页面报错时，前端也会把 `requestId` 拼到错误文案里。你可以用这个编号直接在日志里搜索对应请求：

```bash
rg 'YOUR_REQUEST_ID' logs/qdecision/server.jsonl
```

## 这次修掉的真实问题

之前调用 Ollama `/api/chat` 时没有显式关闭 reasoning/thinking，`glm-4.7-flash:latest` 和 `qwen3.5:35b` 会把结构化输出塞进 `thinking`，而不是 `content`。旧代码只读 `content`，所以会误判成空响应，然后一路 fallback。

现在做了两层修复：

- 请求体默认加 `think: false`
- 如果某些模型仍返回空 `content`，会尝试从 `thinking` 里提取合法 JSON，并把来源记进日志
