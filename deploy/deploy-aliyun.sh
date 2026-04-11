#!/bin/bash
# deploy-aliyun.sh
# 阿里云云端部署脚本

set -e

echo "======================================"
echo "  Phy-Agent 阿里云部署脚本"
echo "======================================"

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
NC='\033[0m' # No Color

# 检查前置条件
check_requirements() {
    echo -e "${GREEN}[1/5] 检查前置条件...${NC}"
    
    if ! command -v aliyun &> /dev/null; then
        echo "未安装阿里云 CLI，请先安装："
        echo "  curl -fsSL https://aliyuncli.alibaba.com/download.sh | bash"
        exit 1
    fi
    
    echo "✓ 阿里云 CLI 已安装"
}

# 配置参数
configure() {
    echo -e "${GREEN}[2/5] 配置部署参数...${NC}"
    
    read -p "请输入地域 ID (默认: cn-hangzhou): " REGION
    REGION=${REGION:-cn-hangzhou}
    
    read -p "请输入实例类型 (默认: ecs.s6-c1m2.large): " INSTANCE_TYPE
    INSTANCE_TYPE=${INSTANCE_TYPE:-ecs.s6-c1m2.large}
    
    read -p "请输入安全组 ID (sg-xxx): " SECURITY_GROUP_ID
    read -p "请输入虚拟交换机 ID (vsw-xxx): " VSWITCH_ID
    
    echo "地域: $REGION"
    echo "实例类型: $INSTANCE_TYPE"
}

# 创建实例
create_instance() {
    echo -e "${GREEN}[3/5] 创建 ECS 实例...${NC}"
    
    INSTANCE_ID=$(aliyun ecs CreateInstance \
        --RegionId "$REGION" \
        --InstanceType "$INSTANCE_TYPE" \
        --ImageId centos_7_9_64_20G_alibase_20211221 \
        --SecurityGroupId "$SECURITY_GROUP_ID" \
        --VSwitchId "$VSWITCH_ID" \
        --SystemDisk.Category cloud_essd \
        --InternetChargeType PayByTraffic \
        --InternetMaxBandwidthOut 5 \
        --InstanceName phy-agent-server \
        --QueryInstancesParams.Force true \
        --Output cols=InstanceId,PublicIpAddress.InstanceIpAddress table)
    
    echo "实例创建成功！"
    echo "$INSTANCE_ID"
}

# 等待实例就绪
wait_instance() {
    echo -e "${GREEN}[4/5] 等待实例启动...${NC}"
    
    aliyun ecs WaitForInstanceStatus \
        --RegionId "$REGION" \
        --InstanceId "$INSTANCE_ID" \
        --Status Running
    
    echo "实例已启动！"
}

# 安装配置
setup_server() {
    echo -e "${GREEN}[5/5] 在服务器上安装 Phy-Agent...${NC}"
    
    INSTANCE_IP=$(aliyun ecs DescribeInstanceAttribute \
        --RegionId "$REGION" \
        --InstanceId "$INSTANCE_ID" \
        --QueryParams.Force true \
        --Output cols=PublicIpAddress.IpAddress table | grep -oP '\d+\.\d+\.\d+\.\d+')
    
    echo "服务器 IP: $INSTANCE_IP"
    
    ssh -o StrictHostKeyChecking=no root@$INSTANCE_IP << 'EOF'
        # 安装 Docker
        curl -fsSL https://get.docker.com | sh
        systemctl enable docker
        systemctl start docker
        
        # 安装 Node.js 22
        curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
        apt-get install -y nodejs
        
        # 安装 OpenClaw
        npm i -g openclaw
        
        # 创建工作目录
        mkdir -p ~/.openclaw/phy-agent
        
        echo "服务器环境配置完成！"
EOF

    echo -e "${GREEN}======================================${NC}"
    echo -e "${GREEN}  部署完成！${NC}"
    echo -e "${GREEN}======================================${NC}"
    echo ""
    echo "📍 服务器 IP: $INSTANCE_IP"
    echo "📍 管理端口: 18789"
    echo ""
    echo "下一步："
    echo "1. 复制 Phy-Agent 配置到 ~/.openclaw/phy-agent/"
    echo "2. 配置 QQ 机器人凭证"
    echo "3. 运行: ssh root@$INSTANCE_IP 'openclaw gateway start'"
    echo ""
}

# 主流程
main() {
    check_requirements
    configure
    create_instance
    wait_instance
    setup_server
}

main "$@"
