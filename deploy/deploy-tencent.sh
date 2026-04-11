#!/bin/bash
# deploy-tencent.sh
# 腾讯云 Lighthouse 部署脚本

set -e

echo "======================================"
echo "  Phy-Agent 腾讯云部署脚本"
echo "======================================"

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${YELLOW}腾讯云 Lighthouse 部署（推荐）${NC}"
echo "Lighthouse 优势："
echo "  ✅ 预装 Docker，开箱即用"
echo "  ✅ 价格便宜（约30元/月）"
echo "  ✅ 5分钟快速创建"
echo ""

# 检查前置
check_requirements() {
    echo -e "${GREEN}[1/5] 检查前置条件...${NC}"
    
    if ! command -v ssh &> /dev/null; then
        echo "请安装 SSH 客户端"
        exit 1
    fi
    
    echo "✓ 前置检查通过"
}

# 获取服务器信息
get_server_info() {
    echo -e "${GREEN}[2/5] 配置服务器信息...${NC}"
    
    read -p "请输入服务器 IP 地址: " SERVER_IP
    read -p "请输入登录用户名 (默认: ubuntu): " SERVER_USER
    SERVER_USER=${SERVER_USER:-ubuntu}
    
    echo "服务器: $SERVER_USER@$SERVER_IP"
}

# 安装环境
setup_environment() {
    echo -e "${GREEN}[3/5] 安装服务器环境...${NC}"
    
    ssh -o StrictHostKeyChecking=no $SERVER_USER@$SERVER_IP << 'EOF'
        echo "=== 更新系统 ==="
        sudo apt update && sudo apt upgrade -y
        
        echo "=== 安装 Node.js 22 ==="
        curl -fsSL https://deb.nodesource.com/setup_22.x | sudo bash -
        sudo apt install -y nodejs
        
        echo "=== 验证安装 ==="
        node --version
        npm --version
        
        echo "=== 安装 PM2 (进程管理) ==="
        sudo npm install -g pm2
        
        echo "=== 创建工作目录 ==="
        mkdir -p ~/.openclaw/phy-agent
        
        echo "=== 创建 Systemd 服务 ==="
        sudo tee /etc/systemd/system/phy-agent.service > /dev/null << 'SERVICE'
[Unit]
Description=Phy-Agent Physics Assistant
After=network.target

[Service]
Type=simple
User=ubuntu
WorkingDirectory=/home/ubuntu/.openclaw
ExecStart=/usr/bin/openclaw gateway start --host 0.0.0.0 --port 18789
Restart=on-failure
RestartSec=10

[Install]
WantedBy=multi-user.target
SERVICE
        
        sudo systemctl daemon-reload
        echo "✓ 环境配置完成"
EOF
    
    echo "✓ 服务器环境已配置"
}

# 配置 Phy-Agent
configure_phy_agent() {
    echo -e "${GREEN}[4/5] 配置 Phy-Agent...${NC}"
    
    # 显示需要上传的内容
    echo ""
    echo "请将 Phy-Agent 文件夹上传到服务器："
    echo "  命令: scp -r /path/to/phy-agent $SERVER_USER@$SERVER_IP:~/.openclaw/"
    echo ""
    echo "或者使用 rsync："
    echo "  rsync -avz --exclude='node_modules' ./phy-agent/ $SERVER_USER@$SERVER_IP:~/.openclaw/phy-agent/"
    echo ""
    
    read -p "上传完成后按回车继续..."
    
    # 配置 QQ 机器人
    ssh $SERVER_USER@$SERVER_IP << 'EOF'
        cd ~/.openclaw
        
        # 配置环境变量
        echo "请在下方输入 QQ 机器人凭证："
        read -p "APP_ID: " APP_ID
        read -p "APP_SECRET: " APP_SECRET
        
        # 写入环境变量
        sudo tee /etc/environment > /dev/null << 'ENV'
QQBOT_APP_ID=$APP_ID
QQBOT_CLIENT_SECRET=$APP_SECRET
ENV
        
        # 添加 QQ 机器人渠道
        openclaw channels add --channel qqbot --token "$APP_ID:$APP_SECRET"
        
        echo "✓ QQ 机器人配置完成"
EOF
}

# 启动服务
start_service() {
    echo -e "${GREEN}[5/5] 启动服务...${NC}"
    
    ssh $SERVER_USER@$SERVER_IP << 'EOF'
        # 启动服务
        sudo systemctl enable phy-agent
        sudo systemctl start phy-agent
        
        # 检查状态
        sleep 2
        sudo systemctl status phy-agent
        
        # 检查端口
        sudo netstat -tlnp | grep 18789 || sudo ss -tlnp | grep 18789
        
        echo ""
        echo "======================================"
        echo "  部署完成！"
        echo "======================================"
        echo ""
        echo "📍 访问地址: http://$SERVER_IP:18789"
        echo "📍 管理命令:"
        echo "   启动: sudo systemctl start phy-agent"
        echo "   停止: sudo systemctl stop phy-agent"
        echo "   重启: sudo systemctl restart phy-agent"
        echo "   日志: sudo journalctl -u phy-agent -f"
        echo ""
EOF
}

# 主流程
main() {
    check_requirements
    get_server_info
    setup_environment
    configure_phy_agent
    start_service
}

main "$@"
