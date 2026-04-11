#!/bin/bash
# deploy-docker.sh
# Docker 部署脚本

set -e

echo "======================================"
echo "  Phy-Agent Docker 部署脚本"
echo "======================================"

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

# 检查 Docker
check_docker() {
    echo -e "${GREEN}[1/4] 检查 Docker...${NC}"
    
    if ! command -v docker &> /dev/null; then
        echo -e "${RED}Docker 未安装，正在安装...${NC}"
        curl -fsSL https://get.docker.com | sh
        systemctl enable docker
        systemctl start docker
    fi
    
    docker --version
    echo "✓ Docker 已就绪"
}

# 配置环境变量
configure() {
    echo -e "${GREEN}[2/4] 配置环境变量...${NC}"
    
    # 创建环境变量文件
    cat > .env << 'EOF'
# QQ 机器人配置
APP_ID=your_app_id_here
APP_SECRET=your_app_secret_here

# 服务器配置
PORT=18789
HOST=0.0.0.0
EOF
    
    echo "✓ 已创建 .env 文件"
    echo ""
    echo -e "${YELLOW}请编辑 .env 文件填入你的 QQ 机器人凭证${NC}"
    echo "APP_ID=你的AppID"
    echo "APP_SECRET=你的AppSecret"
    echo ""
    read -p "按回车继续..."
}

# 构建镜像
build() {
    echo -e "${GREEN}[3/4] 构建 Docker 镜像...${NC}"
    
    # 创建 Dockerfile
    cat > Dockerfile << 'EOF'
FROM node:22-slim

# 安装 OpenClaw
RUN npm i -g openclaw

# 创建工作目录
RUN mkdir -p /root/.openclaw/phy-agent

# 复制配置文件
COPY --chown=node:node . /root/.openclaw/

# 暴露端口
EXPOSE 18789

# 切换到 node 用户
USER node

# 启动命令
CMD ["openclaw", "gateway", "start", "--host", "0.0.0.0"]
EOF

    docker build -t phy-agent:latest .
    echo "✓ 镜像构建完成: phy-agent:latest"
}

# 运行容器
run() {
    echo -e "${GREEN}[4/4] 启动容器...${NC}"
    
    # 创建数据目录
    mkdir -p data
    
    # 停止并删除旧容器（如果存在）
    docker rm -f phy-agent 2>/dev/null || true
    
    # 启动新容器
    docker run -d \
        --name phy-agent \
        --restart unless-stopped \
        -p 18789:18789 \
        --env-file .env \
        -v $(pwd)/data:/root/.openclaw \
        -v $(pwd)/phy-agent:/root/.openclaw/phy-agent \
        phy-agent:latest
    
    echo "✓ 容器已启动"
    echo ""
    echo "======================================"
    echo -e "${GREEN}  部署完成！${NC}"
    echo "======================================"
    echo ""
    echo "📍 访问地址: http://localhost:18789"
    echo ""
    echo "常用命令："
    echo "  查看日志: docker logs -f phy-agent"
    echo "  停止服务: docker stop phy-agent"
    echo "  重启服务: docker restart phy-agent"
    echo ""
}

# 主流程
main() {
    check_docker
    configure
    build
    run
}

main "$@"
