# Phy-Agent 物理助教

> 🤖 专注初中物理的 AI 智能助教，让学习更有趣

## 功能特点

- 📖 **知识点答疑** — 初二/初三物理全覆盖
- 📝 **例题讲解** — 回答后附带例题和变式练习
- 📱 **响应式设计** — 手机/电脑都能用
- 🔢 **规范格式** — 物理量下标清晰，公式突出显示

## 在线体验

🌐 **访问地址**：http://43.129.232.135:4040

## 快速部署

### 方法一：直接运行

```bash
cd web
npm install
node chat-server.js
# 访问 http://localhost:4040
```

### 方法二：Docker 部署

```bash
cd deploy
bash deploy-docker.sh
```

### 方法三：云服务器部署

```bash
# 腾讯云
bash deploy/deploy-tencent.sh

# 阿里云
bash deploy/deploy-aliyun.sh
```

## 项目结构

```
phy-agent/
├── web/                  # Web 聊天界面
│   ├── index.html       # 主页面
│   ├── chat-server.js   # Node.js 后端服务
│   └── package.json
├── deploy/              # 部署脚本
│   ├── deploy-docker.sh
│   ├── deploy-tencent.sh
│   └── deploy-aliyun.sh
├── SKILL.md            # OpenClaw 技能配置
├── SOUL.md             # 角色设定
├── MEMORY.md           # 知识库
└── AGENTS.md           # Agent 配置
```

## 技术栈

- **前端**: 原生 HTML/CSS/JavaScript（无框架依赖）
- **后端**: Node.js HTTP 服务
- **AI**: OpenClaw Gateway (支持各大模型)
- **部署**: Docker / 云服务器

## 定制开发

### 修改 AI 提示词

编辑 `web/index.html` 中的 `systemPrompt` 变量：

```javascript
const systemPrompt = `你是一个初中物理老师...`;
```

### 添加新功能

参考 `AGENTS.md` 和 `SOUL.md` 进行定制。

## License

MIT License

---

_Phy-Agent · 让每个学生都能轻松学物理_
