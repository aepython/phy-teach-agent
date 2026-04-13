/**
 * Phy-Agent Web Chat Server v3 - Streaming Support
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 4040;
const OPENCLAW_API = 'http://127.0.0.1:17406/v1/chat/completions';
const TOKEN = '2b5d513c235b63179f300460f5b7b190a216972c2d09e818';
const STATS_FILE = path.join(__dirname, 'stats.json');

// 访问统计
function getStats() {
  try {
    const data = fs.readFileSync(STATS_FILE, 'utf8');
    return JSON.parse(data);
  } catch (e) {
    return { visits: 0, today: 0, date: new Date().toDateString() };
  }
}

function incrementStats() {
  const stats = getStats();
  const today = new Date().toDateString();
  if (stats.date !== today) {
    stats.today = 0;
    stats.date = today;
  }
  stats.visits++;
  stats.today++;
  fs.writeFileSync(STATS_FILE, JSON.stringify(stats));
  return stats;
}

// 清理AI回复中的特殊符号和格式
function cleanResponse(text) {
  return text
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s*/gm, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/\$\$?([^$]+)\$\$/g, '$1')
    .replace(/^\|.*\|$/gm, '')
    .replace(/^[-*_]{3,}\s*$/gm, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[\u{1F300}-\u{1F9FF}]/gu, '')
    .replace(/[\u{2600}-\u{26FF}]/gu, '')
    .replace(/[\u{2700}-\u{27BF}]/gu, '')
    .replace(/[🔌💡🎯😊📚⚡🔥🧪🎓✨]/gu, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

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
        const { messages, stream } = JSON.parse(body);
        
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
        
        // 如果客户端请求流式输出
        if (stream) {
          res.writeHead(200, {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache',
            'Connection': 'keep-alive'
          });
          
          const proxyReq = http.request(options, (proxyRes) => {
            proxyRes.on('data', (chunk) => {
              const text = chunk.toString();
              // 解析 SSE 格式
              if (text.startsWith('data:')) {
                res.write(text);
              }
            });
            
            proxyRes.on('end', () => {
              res.write('data: [DONE]\n\n');
              res.end();
            });
          });
          
          proxyReq.on('error', (err) => {
            res.write('data: {"error":"' + err.message + '"}\n\n');
            res.end();
          });
          
          // 构建请求体
          const requestBody = JSON.stringify({ 
            model: 'openclaw/phy', 
            messages,
            stream: true
          });
          
          proxyReq.write(requestBody);
          proxyReq.end();
        } else {
          // 非流式响应（保持兼容）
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
        }
        
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: e.message }));
      }
    });
  } else if (parsedUrl.pathname === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', timestamp: Date.now() }));
  } else {
    res.writeHead(404);
    res.end('Not Found');
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('==========================================');
  console.log('  Phy-Agent Web Chat v3 (Streaming) Started!');
  console.log('  URL: http://43.129.232.135:' + PORT);
  console.log('==========================================');
});
