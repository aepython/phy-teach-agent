# Phy-Agent 部署指南

> ☁️ 云端部署 + 🌐 网页嵌入 完整方案

---

## 目录

1. [快速开始](#快速开始)
2. [云端部署](#云端部署)
3. [Docker 部署](#docker-部署)
4. [网页嵌入](#网页嵌入)
5. [QQ 机器人配置](#qq-机器人配置)
6. [常见问题](#常见问题)

---

## 快速开始

### 前提条件

- Node.js v22+
- OpenClaw CLI
- QQ 机器人账号（从 https://q.qq.com/ 获取）

### 安装步骤

```bash
# 1. 安装 OpenClaw
npm i -g openclaw

# 2. 克隆 Phy-Agent
git clone <repo-url> ~/.openclaw/phy-agent

# 3. 配置 QQ 机器人
openclaw channels add --channel qqbot --token "YOUR_APP_ID:YOUR_APP_SECRET"

# 4. 启动
openclaw gateway start
```

---

## 云端部署

### 阿里云部署

```bash
#!/bin/bash
# deploy-aliyun.sh
# 阿里云一键部署脚本

# 配置区域
REGION="cn-hangzhou"
INSTANCE_TYPE="ecs.s6-c1m2.large"

# 1. 创建 ECS 实例
aliyun ecs CreateInstance \
  --RegionId $REGION \
  --InstanceType $INSTANCE_TYPE \
  --ImageId centos_7_9_64_20G_alibase_2021**** \
  --SecurityGroupId sg-xxxxxxxx \
  --VSwitchId vsw-xxxxxxxx

# 2. 安装 Docker
ssh root@<instance-ip> "curl -fsSL https://get.docker.com | sh"

# 3. 部署 OpenClaw
ssh root@<instance-ip> << 'EOF'
  # 安装 Node.js
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
  
  # 安装 OpenClaw
  npm i -g openclaw
  
  # 配置工作区
  mkdir -p ~/.openclaw/phy-agent
  # 复制配置文件（需要手动上传）
  
  # 启动 Gateway
  openclaw gateway start
EOF

echo "部署完成！访问 http://<instance-ip>:18789"
```

### 腾讯云部署

```bash
#!/bin/bash
# deploy-tencent.sh
# 腾讯云一键部署脚本

# 使用 Lighthouse 镜像（预装 Docker）
# 1. 在腾讯云购买 Lighthouse 实例，选择"预装 Docker"

# 2. SSH 连接后执行
ssh ubuntu@<instance-ip> << 'EOF'
  # 安装 Node.js
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs npm
  
  # 安装 OpenClaw
  npm i -g openclaw
  
  # 创建工作区
  mkdir -p ~/.openclaw/phy-agent
  
  # 启动
  openclaw gateway start --port 18789
EOF

echo "部署完成！访问 http://<instance-ip>:18789"
```

---

## Docker 部署

### Dockerfile

```dockerfile
# Phy-Agent Dockerfile
FROM node:22-slim

# 安装 OpenClaw
RUN npm i -g openclaw

# 创建工作目录
RUN mkdir -p /root/.openclaw/phy-agent

# 复制配置文件
COPY *.md /root/.openclaw/phy-agent/

# 暴露端口
EXPOSE 18789

# 启动命令
CMD ["openclaw", "gateway", "start", "--host", "0.0.0.0"]
```

### 构建和运行

```bash
# 构建镜像
docker build -t phy-agent:latest .

# 运行容器
docker run -d \
  --name phy-agent \
  -p 18789:18789 \
  -e QQBOT_APP_ID=your_app_id \
  -e QQBOT_CLIENT_SECRET=your_secret \
  -v $(pwd)/data:/root/.openclaw \
  phy-agent:latest

# 查看日志
docker logs -f phy-agent
```

### Docker Compose（推荐）

```yaml
# docker-compose.yml
version: '3.8'

services:
  phy-agent:
    build: .
    container_name: phy-agent
    ports:
      - "18789:18789"
    environment:
      - QQBOT_APP_ID=${APP_ID}
      - QQBOT_CLIENT_SECRET=${APP_SECRET}
    volumes:
      - ./data:/root/.openclaw
      - ./phy-agent:/root/.openclaw/phy-agent
    restart: unless-stopped
```

启动：
```bash
# 复制环境变量文件
cp .env.example .env
# 编辑 .env 填入你的 QQ 机器人凭证

# 启动
docker-compose up -d

# 查看状态
docker-compose ps
```

---

## 网页嵌入

### 方式一：iframe 嵌入

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <title>Phy-Agent 物理助教</title>
  <style>
    body { margin: 0; padding: 0; }
    iframe {
      width: 100vw;
      height: 100vh;
      border: none;
    }
  </style>
</head>
<body>
  <!-- 嵌入 Phy-Agent 网页版 -->
  <iframe 
    src="http://your-server-ip:18789/web"
    allow="microphone; camera">
  </iframe>
</body>
</html>
```

### 方式二：WebWidget 嵌入

```html
<!DOCTYPE html>
<html>
<head>
  <title>Phy-Agent 物理助教 - 嵌入版</title>
  <script src="https://cdn.example.com/phy-agent-widget.js"></script>
</head>
<body>
  <div id="phy-agent-container"></div>
  
  <script>
    PhyAgent.init({
      container: '#phy-agent-container',
      apiEndpoint: 'http://your-server:18789/api',
      theme: 'light',  // light / dark
      position: 'bottom-right',  // 悬浮位置
      welcome: '你好！我是 Phy-Agent，你的物理助教👋'
    });
  </script>
</body>
</html>
```

### 方式三：React/Vue 组件

```jsx
// React 示例
import { PhyAgentWidget } from 'phy-agent-widget';

function App() {
  return (
    <PhyAgentWidget
      apiEndpoint="http://your-server:18789/api"
      theme="light"
      userRole="student"  // student / teacher
      grade="8"  // 7/8/9
    />
  );
}
```

---

## QQ 机器人配置

### 获取凭证

1. 打开 https://q.qq.com/
2. 创建/登录机器人应用
3. 获取 **AppID** 和 **AppSecret**
4. 开启群聊能力（参考下图）

### 配置

```bash
# 添加 QQ 机器人渠道
openclaw channels add \
  --channel qqbot \
  --token "YOUR_APP_ID:YOUR_APP_SECRET"
```

### 开启群聊能力

在 QQ 开放平台 → 机器人 → 能力配置中开启：
- ✅ 群消息
- ✅ C2C 消息
- ✅ 消息撤回

### 重启生效

```bash
openclaw gateway restart
```

---

## 常见问题

### Q: 部署后无法连接

检查：
1. 端口是否放行（18789）
2. QQ 机器人凭证是否正确
3. 防火墙规则

```bash
# 检查端口
netstat -tlnp | grep 18789

# 检查日志
openclaw logs
```

### Q: 群聊不响应

1. 确认群聊能力已开启
2. 确认机器人已被添加到群
3. 检查 mention 配置

### Q: 语音消息无法识别

确保配置了 STT（语音转文字）服务

---

## 分享给其他人

### 方案一：分享部署好的网址

部署后，分享网页链接给学生直接使用。

### 方案二：发布到 ClawHub

```bash
# 安装 clawhub
npm i -g clawhub

# 登录
clawhub login

# 发布
cd phy-agent
clawhub publish . --slug phy-agent --name "Phy-Agent物理助教" --version 1.0.0
```

其他人安装：
```bash
clawhub install phy-agent
```

---

## 联系方式

- 遇到问题？请提交 Issue
- 需要定制开发？可以联系作者

---

_License: MIT | Phy-Agent v2.0_
