/**
 * Phy-Agent Web Chat Server v2 - With API Proxy & Response Cleaning
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 4040;
const OPENCLAW_API = 'http://127.0.0.1:17406/v1/chat/completions';
const TOKEN = '2b5d513c235b63179f300460f5b7b190a216972c2d09e818';

// 清理AI回复中的特殊符号和格式，但保留可读性
function cleanResponse(text) {
  return text
    // 移除 markdown 标题符号
    .replace(/^#{1,6}\s+/gm, '')
    // 移除引用符号 >
    .replace(/^>\s*/gm, '')
    // 移除加粗符号，但保留内容
    .replace(/\*\*(.*?)\*\*/g, '$1')
    // 移除斜体符号
    .replace(/\*(.*?)\*/g, '$1')
    // 移除行内代码
    .replace(/`([^`]+)`/g, '$1')
    // 移除代码块
    .replace(/```[\s\S]*?```/g, '')
    // 移除 LaTeX 数学公式，改成更易读的格式
    .replace(/\$\$?([^$]+)\$\$/g, '$1')
    // 移除整行表格 | xxx | xxx |
    .replace(/^\|.*\|$/gm, '')
    // 移除分隔线
    .replace(/^[-*_]{3,}\s*$/gm, '')
    // 移除 markdown 链接
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    // 移除 emoji
    .replace(/[\u{1F300}-\u{1F9FF}]/gu, '')
    .replace(/[\u{2600}-\u{26FF}]/gu, '')
    .replace(/[\u{2700}-\u{27BF}]/gu, '')
    .replace(/[🔌💡🎯😊📚⚡🔥🧪🎓✨]/gu, '')
    // 清理多余空行
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// HTTP Server
const server = http.createServer((req, res) => {
  const parsedUrl = require('url').parse(req.url, true);
  
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  
  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }
  
  if (parsedUrl.pathname === '/' || parsedUrl.pathname === '/index.html') {
    fs.readFile(path.join(__dirname, 'index.html'), (err, data) => {
      if (err) {
        res.writeHead(500);
        res.end('Error');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(data);
    });
  } else if (parsedUrl.pathname === '/api/chat') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try {
        const { messages, grade } = JSON.parse(body);
        
        // 构建发送给 AI 的消息
        const gradeText = grade === 7 ? '七年级' : grade === 8 ? '八年级' : '九年级';
        
        const options = {
          hostname: '127.0.0.1',
          port: 17406,
          path: '/v1/chat/completions',
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + TOKEN
          }
        };
        
        const proxyReq = http.request(options, (proxyRes) => {
          let data = '';
          proxyRes.on('data', chunk => data += chunk);
          proxyRes.on('end', () => {
            try {
              const parsed = JSON.parse(data);
              if (parsed.choices && parsed.choices[0] && parsed.choices[0].message) {
                parsed.choices[0].message.content = cleanResponse(parsed.choices[0].message.content);
              }
              res.writeHead(proxyRes.statusCode, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify(parsed));
            } catch (e) {
              res.writeHead(500, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ error: 'Parse error' }));
            }
          });
        });
        
        proxyReq.on('error', (err) => {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: err.message }));
        });
        
        proxyReq.write(JSON.stringify({ model: 'openclaw/phy', messages }));
        proxyReq.end();
        
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: e.message }));
      }
    });
  } else if (parsedUrl.pathname === '/api/health') {
    // 健康检查
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', timestamp: Date.now() }));
  } else {
    res.writeHead(404);
    res.end('Not Found');
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('==========================================');
  console.log('  Phy-Agent Web Chat v2 Started!');
  console.log('  URL: http://43.129.232.135:' + PORT);
  console.log('==========================================');
});
