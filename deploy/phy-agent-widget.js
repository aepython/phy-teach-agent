/**
 * Phy-Agent Web Widget
 * 网页嵌入组件
 * 
 * 使用方式：
 * 1. iframe 嵌入：<iframe src="http://your-server:18789/web">
 * 2. Widget 嵌入：<script src="phy-agent-widget.js"></script>
 */

(function() {
  'use strict';

  // 默认配置
  const DEFAULT_CONFIG = {
    apiEndpoint: 'http://localhost:18789',
    theme: 'light',
    position: 'bottom-right',
    welcome: '你好！我是 Phy-Agent，你的物理助教👋',
    container: null,
    userRole: 'student',
    grade: 8
  };

  // 样式
  const STYLES = `
    .phy-agent-widget {
      position: fixed;
      bottom: 20px;
      right: 20px;
      z-index: 999999;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }
    
    .phy-agent-btn {
      width: 60px;
      height: 60px;
      border-radius: 50%;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      border: none;
      cursor: pointer;
      box-shadow: 0 4px 20px rgba(102, 126, 234, 0.4);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 28px;
      transition: transform 0.3s, box-shadow 0.3s;
    }
    
    .phy-agent-btn:hover {
      transform: scale(1.1);
      box-shadow: 0 6px 25px rgba(102, 126, 234, 0.5);
    }
    
    .phy-agent-btn.closing {
      transform: rotate(45deg);
    }
    
    .phy-agent-chat {
      position: absolute;
      bottom: 80px;
      right: 0;
      width: 380px;
      height: 550px;
      background: white;
      border-radius: 16px;
      box-shadow: 0 10px 40px rgba(0, 0, 0, 0.15);
      display: none;
      flex-direction: column;
      overflow: hidden;
      animation: slideUp 0.3s ease;
    }
    
    .phy-agent-chat.open {
      display: flex;
    }
    
    @keyframes slideUp {
      from { opacity: 0; transform: translateY(20px); }
      to { opacity: 1; transform: translateY(0); }
    }
    
    .phy-agent-header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 16px 20px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    
    .phy-agent-header-info {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    
    .phy-agent-avatar {
      width: 40px;
      height: 40px;
      background: rgba(255,255,255,0.2);
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 20px;
    }
    
    .phy-agent-title {
      font-weight: 600;
      font-size: 16px;
    }
    
    .phy-agent-subtitle {
      font-size: 12px;
      opacity: 0.8;
    }
    
    .phy-agent-close {
      background: none;
      border: none;
      color: white;
      font-size: 24px;
      cursor: pointer;
      padding: 4px;
      line-height: 1;
    }
    
    .phy-agent-messages {
      flex: 1;
      overflow-y: auto;
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    
    .phy-agent-message {
      max-width: 85%;
      padding: 12px 16px;
      border-radius: 16px;
      font-size: 14px;
      line-height: 1.5;
    }
    
    .phy-agent-message.bot {
      background: #f1f3f4;
      color: #333;
      align-self: flex-start;
      border-bottom-left-radius: 4px;
    }
    
    .phy-agent-message.user {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      align-self: flex-end;
      border-bottom-right-radius: 4px;
    }
    
    .phy-agent-input-area {
      padding: 12px 16px;
      border-top: 1px solid #eee;
      display: flex;
      gap: 8px;
    }
    
    .phy-agent-input {
      flex: 1;
      border: 1px solid #ddd;
      border-radius: 24px;
      padding: 10px 16px;
      font-size: 14px;
      outline: none;
      transition: border-color 0.2s;
    }
    
    .phy-agent-input:focus {
      border-color: #667eea;
    }
    
    .phy-agent-send {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      border: none;
      color: white;
      width: 44px;
      height: 44px;
      border-radius: 50%;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 18px;
      transition: transform 0.2s;
    }
    
    .phy-agent-send:hover {
      transform: scale(1.05);
    }
    
    /* 暗色主题 */
    .phy-agent-widget.dark .phy-agent-chat {
      background: #1a1a2e;
      color: #eee;
    }
    
    .phy-agent-widget.dark .phy-agent-message.bot {
      background: #2d2d44;
      color: #eee;
    }
    
    .phy-agent-widget.dark .phy-agent-input {
      background: #2d2d44;
      border-color: #3d3d5c;
      color: #eee;
    }
    
    /* 响应式 */
    @media (max-width: 480px) {
      .phy-agent-chat {
        width: calc(100vw - 40px);
        height: calc(100vh - 120px);
        right: -10px;
      }
    }
  `;

  // 主类
  class PhyAgentWidget {
    constructor(config) {
      this.config = { ...DEFAULT_CONFIG, ...config };
      this.isOpen = false;
      this.messages = [];
      
      this.init();
    }

    init() {
      this.injectStyles();
      this.createDOM();
      this.bindEvents();
      
      // 显示欢迎消息
      if (this.config.welcome) {
        setTimeout(() => {
          this.addMessage('bot', this.config.welcome);
        }, 500);
      }
    }

    injectStyles() {
      const style = document.createElement('style');
      style.textContent = STYLES;
      document.head.appendChild(style);
    }

    createDOM() {
      const container = document.querySelector(this.config.container) || document.body;
      
      this.widget = document.createElement('div');
      this.widget.className = `phy-agent-widget ${this.config.theme}`;
      this.widget.innerHTML = `
        <div class="phy-agent-chat">
          <div class="phy-agent-header">
            <div class="phy-agent-header-info">
              <div class="phy-agent-avatar">📚</div>
              <div>
                <div class="phy-agent-title">Phy-Agent</div>
                <div class="phy-agent-subtitle">初中物理智能助教</div>
              </div>
            </div>
            <button class="phy-agent-close">×</button>
          </div>
          <div class="phy-agent-messages"></div>
          <div class="phy-agent-input-area">
            <input type="text" class="phy-agent-input" placeholder="输入你的问题...">
            <button class="phy-agent-send">➤</button>
          </div>
        </div>
        <button class="phy-agent-btn">📚</button>
      `;
      
      container.appendChild(this.widget);
      
      this.chatEl = this.widget.querySelector('.phy-agent-chat');
      this.messagesEl = this.widget.querySelector('.phy-agent-messages');
      this.inputEl = this.widget.querySelector('.phy-agent-input');
      this.sendBtn = this.widget.querySelector('.phy-agent-send');
      this.toggleBtn = this.widget.querySelector('.phy-agent-btn');
      this.closeBtn = this.widget.querySelector('.phy-agent-close');
    }

    bindEvents() {
      this.toggleBtn.addEventListener('click', () => this.toggle());
      this.closeBtn.addEventListener('click', () => this.close());
      this.sendBtn.addEventListener('click', () => this.send());
      this.inputEl.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') this.send();
      });
    }

    toggle() {
      this.isOpen ? this.close() : this.open();
    }

    open() {
      this.isOpen = true;
      this.chatEl.classList.add('open');
      this.toggleBtn.classList.remove('closing');
      this.inputEl.focus();
    }

    close() {
      this.isOpen = false;
      this.chatEl.classList.remove('open');
      this.toggleBtn.classList.add('closing');
    }

    addMessage(role, content) {
      const msg = document.createElement('div');
      msg.className = `phy-agent-message ${role}`;
      msg.textContent = content;
      this.messagesEl.appendChild(msg);
      this.messagesEl.scrollTop = this.messagesEl.scrollHeight;
      
      this.messages.push({ role, content });
    }

    async send() {
      const text = this.inputEl.value.trim();
      if (!text) return;
      
      this.addMessage('user', text);
      this.inputEl.value = '';
      
      // 发送请求
      try {
        const response = await fetch(`${this.config.apiEndpoint}/api/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: text,
            role: this.config.userRole,
            grade: this.config.grade
          })
        });
        
        const data = await response.json();
        this.addMessage('bot', data.reply || '抱歉，我暂时无法回答这个问题。');
      } catch (error) {
        this.addMessage('bot', '网络错误，请稍后重试。');
      }
    }
  }

  // 导出
  window.PhyAgent = {
    init: function(config) {
      return new PhyAgentWidget(config);
    }
  };

  // 自动初始化（如果设置了 data 属性）
  document.querySelectorAll('[data-phy-agent]').forEach(el => {
    const config = JSON.parse(el.dataset.phyAgent || '{}');
    new PhyAgentWidget({ container: el, ...config });
  });

})();
