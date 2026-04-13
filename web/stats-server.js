/**
 * Phy-Agent Stats & Monitoring Server
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 4050;
const STATS_FILE = path.join(__dirname, 'stats.json');

function getStats() {
  try {
    const data = fs.readFileSync(STATS_FILE, 'utf8');
    const stats = JSON.parse(data);
    if (!stats.records) stats.records = [];
    return stats;
  } catch (e) {
    return { visits: 0, today: 0, date: new Date().toDateString(), records: [] };
  }
}

function incrementStats(req, question) {
  const stats = getStats();
  const today = new Date().toDateString();
  if (stats.date !== today) {
    stats.today = 0;
    stats.date = today;
    stats.records = [];
  }
  stats.visits++;
  stats.today++;
  
  // 获取客户端 IP
  const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim() 
    || req.socket.remoteAddress 
    || 'unknown';
  
  stats.records.push({
    ip: ip,
    question: question || '',
    time: new Date().toISOString()
  });
  
  // 只保留最近 100 条记录
  if (stats.records.length > 100) {
    stats.records = stats.records.slice(-100);
  }
  
  fs.writeFileSync(STATS_FILE, JSON.stringify(stats));
  return stats;
}

const HTML = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Phy-Agent 统计中心</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      min-height: 100vh;
      padding: 20px;
    }
    .container {
      background: white;
      border-radius: 24px;
      padding: 30px;
      max-width: 700px;
      margin: 0 auto;
      box-shadow: 0 20px 60px rgba(0,0,0,0.3);
    }
    h1 { font-size: 22px; color: #333; margin-bottom: 24px; text-align: center; }
    .stats-row { display: flex; gap: 16px; margin-bottom: 24px; }
    .stat-card {
      flex: 1;
      background: #f8f9fa;
      border-radius: 16px;
      padding: 20px;
      text-align: center;
    }
    .stat-number {
      font-size: 36px;
      font-weight: bold;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .stat-label { color: #666; font-size: 13px; margin-top: 6px; }
    .refresh-btn {
      width: 100%;
      padding: 12px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      border: none;
      border-radius: 10px;
      font-size: 15px;
      cursor: pointer;
      margin-bottom: 20px;
    }
    .refresh-btn:hover { opacity: 0.9; }
    .record-list { max-height: 400px; overflow-y: auto; }
    .record-item {
      padding: 12px;
      background: #f8f9fa;
      border-radius: 10px;
      margin-bottom: 10px;
    }
    .record-header {
      display: flex;
      justify-content: space-between;
      margin-bottom: 8px;
      font-size: 12px;
    }
    .record-ip { font-family: monospace; color: #667eea; }
    .record-time { color: #999; }
    .record-question {
      background: #fff;
      padding: 10px;
      border-radius: 6px;
      font-size: 14px;
      color: #333;
      border-left: 3px solid #667eea;
    }
    .no-data { text-align: center; color: #999; padding: 30px; }
    .footer { text-align: center; margin-top: 20px; color: #999; font-size: 12px; }
  </style>
</head>
<body>
  <div class="container">
    <h1>Phy-Agent 统计中心</h1>
    <div class="stats-row">
      <div class="stat-card">
        <div class="stat-number" id="totalCount">0</div>
        <div class="stat-label">总访问次数</div>
      </div>
      <div class="stat-card">
        <div class="stat-number" id="todayCount">0</div>
        <div class="stat-label">今日访问</div>
      </div>
    </div>
    <button class="refresh-btn" onclick="loadStats()">刷新数据</button>
    <h3 style="margin-bottom: 12px; color: #333; font-size: 15px;">最近提问记录</h3>
    <div class="record-list" id="recordList">
      <div class="no-data">加载中...</div>
    </div>
    <div class="footer">最后更新：<span id="lastUpdate">-</span></div>
  </div>
  <script>
    function formatTime(isoString) {
      const d = new Date(isoString);
      return d.toLocaleString('zh-CN');
    }
    
    function loadStats() {
      fetch('/api/stats')
        .then(r => r.json())
        .then(data => {
          document.getElementById('totalCount').textContent = data.visits;
          document.getElementById('todayCount').textContent = data.today;
          document.getElementById('lastUpdate').textContent = new Date().toLocaleString('zh-CN');
          
          const list = document.getElementById('recordList');
          if (data.records && data.records.length > 0) {
            list.innerHTML = data.records.slice().reverse().map(r => 
              '<div class="record-item">' +
                '<div class="record-header">' +
                  '<span class="record-ip">' + r.ip + '</span>' +
                  '<span class="record-time">' + formatTime(r.time) + '</span>' +
                '</div>' +
                '<div class="record-question">' + (r.question || '（页面访问）') + '</div>' +
              '</div>'
            ).join('');
          } else {
            list.innerHTML = '<div class="no-data">暂无提问记录</div>';
          }
        });
    }
    loadStats();
    setInterval(loadStats, 5000);
  </script>
</body>
</html>`;

const server = http.createServer((req, res) => {
  const parsedUrl = require('url').parse(req.url, true);
  
  res.setHeader('Access-Control-Allow-Origin', '*');
  
  if (parsedUrl.pathname === '/' || parsedUrl.pathname === '/index.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(HTML);
  } else if (parsedUrl.pathname === '/api/stats') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      let question = '';
      try {
        if (body) {
          const data = JSON.parse(body);
          question = data.question || '';
        }
      } catch (e) {}
      const stats = incrementStats(req, question);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(stats));
    });
  } else {
    res.writeHead(404);
    res.end('Not Found');
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('==========================================');
  console.log('  Phy-Agent Stats Server Started!');
  console.log('  URL: http://43.129.232.135:' + PORT);
  console.log('==========================================');
});
