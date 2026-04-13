# Learnings

Corrections, insights, and knowledge gaps.

---

# 2026-04-12 每日复盘

## 复盘结果

### 1. .learnings/ 文件状态
- `LEARNINGS.md` — 空模板，无新增条目
- `ERRORS.md` — 空模板，无新增条目
- `FEATURE_REQUESTS.md` — 空模板，无新增条目
- **结论**：本次无新经验需要 promote

### 2. memory/ 目录检查
- `memory/2026-04-10.md`：包含部署/技术文档，MEMORY.md 为物理教学知识库，两者定位不同（MEMORY.md 专注物理教学，memory/*.md 专注技术/运营）
- `memory/2026-04-10.md` 无需 promote 到 MEMORY.md（定位不符）

### 3. Memory Hygiene 检查
- LanceDB 路径 `~/.clawdbot/memory/lancedb/` **不存在**
- 当前 Phy-Agent 使用 OpenClaw 内置 memory 系统，无 bloated LanceDB 问题
- **结论**：无需清理

### 4. 技术债务备注
- `chat-server.js` 后处理过滤器（过滤 markdown/emoji/LaTeX）是有效实现，可复用
- 网页聊天部署信息保留在 `memory/2026-04-10.md` 即可

### 5. 健康状态
- `.learnings/` 三个文件均为空模板，建议后续答疑中有新洞察时及时记录
- MEMORY.md 最新（v2.0，2026-04-10），内容扎实，无需更新

---

# 历史条目

（无）
