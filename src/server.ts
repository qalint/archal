import { createServer, IncomingMessage, ServerResponse } from 'http';
import { CoverageCollector } from './collector';
import { CoverageLogger } from './logger';

export class CoverageServer {
  private collector: CoverageCollector;
  private logger: CoverageLogger;
  private server: ReturnType<typeof createServer> | null = null;
  private port: number = 3002;

  constructor(collector: CoverageCollector, logger: CoverageLogger) {
    this.collector = collector;
    this.logger = logger;
  }

  /**
   * Start the coverage server
   */
  start(): void {
    if (this.server) {
      return;
    }

    this.server = createServer((req: IncomingMessage, res: ServerResponse) => {
      this.handleRequest(req, res);
    });

    this.server.listen(this.port, () => {
      this.logger.info(`Coverage server started on port ${this.port}`);
    });

    // Handle server errors
    this.server.on('error', (error) => {
      this.logger.error(`Coverage server error: ${error.message}`, {
        port: this.port
      });
    });
  }

  /**
   * Stop the coverage server
   */
  stop(): void {
    if (this.server) {
      this.server.close(() => {
        this.logger.info('Coverage server stopped');
      });
      this.server = null;
    }
  }

  /**
   * Handle HTTP requests
   */
  private handleRequest(req: IncomingMessage, res: ServerResponse): void {
    const url = req.url || '';
    const method = req.method || 'GET';

    // Set CORS headers
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    // Handle preflight requests
    if (method === 'OPTIONS') {
      res.writeHead(200);
      res.end();
      return;
    }

    try {
      if (method === 'GET' && url === '/api/coverage') {
        this.handleGetCoverage(res);
      } else if (method === 'POST' && url === '/api/reset') {
        this.handleResetCoverage(res);
      } else if (method === 'GET' && url === '/dashboard') {
        this.handleGetDashboard(res);
      } else {
        this.sendJson(res, 404, { error: 'Endpoint not found' });
      }
    } catch (error) {
      this.logger.error(`Server request error: ${(error as Error).message}`, {
        url,
        method
      });
      this.sendJson(res, 500, { error: 'Internal server error' });
    }
  }

  /**
   * Handle GET /api/coverage
   */
  private handleGetCoverage(res: ServerResponse): void {
    this.collector.syncFromIstanbul();
    const metrics = this.collector.getAllMetrics();
    const stats = this.collector.getStats();

    const response = {
      metrics,
      summary: stats,
      timestamp: new Date().toISOString()
    };

    this.sendJson(res, 200, response);
  }

  /**
   * Handle POST /api/reset
   */
  private handleResetCoverage(res: ServerResponse): void {
    this.collector.reset();
    this.sendJson(res, 200, { message: 'Coverage data reset successfully' });
  }

  /**
   * Handle GET /dashboard
   */
  private handleGetDashboard(res: ServerResponse): void {
    const html = this.generateDashboardHtml();
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(html);
  }

  /**
   * Generate the dashboard HTML
   */
  private generateDashboardHtml(): string {
    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Runtime Coverage Dashboard</title>
    <style>
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            margin: 0;
            padding: 20px;
            background-color: #f0f2f5;
        }
        .container {
            max-width: 1200px;
            margin: 0 auto;
            background: white;
            border-radius: 12px;
            box-shadow: 0 4px 20px rgba(0,0,0,0.08);
            padding: 30px;
        }
        h1 {
            color: #1a1a1a;
            margin-bottom: 30px;
            font-weight: 600;
        }
        .stats {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            margin-bottom: 30px;
        }
        .stat-card {
            background: white;
            padding: 24px;
            border-radius: 10px;
            text-align: center;
            border: 1px solid #e1e4e8;
            border-top: 4px solid #007bff;
            transition: transform 0.2s;
        }
        .stat-card:hover {
            transform: translateY(-2px);
        }
        .stat-value {
            font-size: 2.8em;
            font-weight: 700;
            margin-bottom: 8px;
        }
        .stat-label {
            color: #586069;
            font-size: 0.85em;
            text-transform: uppercase;
            letter-spacing: 1.2px;
            font-weight: 600;
        }
        .badge {
            padding: 5px 10px;
            border-radius: 6px;
            font-size: 0.85em;
            font-weight: 700;
        }
        .badge-success { background: #e6ffed; color: #22863a; }
        .badge-warning { background: #fff8e1; color: #b08800; }
        .badge-danger { background: #ffeef0; color: #d73a49; }
        
        .controls {
            margin-bottom: 25px;
            display: flex;
            gap: 12px;
        }
        button {
            padding: 10px 20px;
            border-radius: 6px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s;
            border: 1px solid transparent;
        }
        .btn-primary {
            background: #007bff;
            color: white;
        }
        .btn-primary:hover { background: #0056b3; }
        .btn-outline {
            background: white;
            border: 1px solid #d1d5da;
            color: #24292e;
        }
        .btn-outline:hover { background: #f6f8fa; }
        
        table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 10px;
        }
        th {
            background-color: #f6f8fa;
            color: #586069;
            font-weight: 600;
            text-transform: uppercase;
            font-size: 0.75em;
            letter-spacing: 0.5px;
            padding: 16px;
            border-bottom: 2px solid #e1e4e8;
            text-align: left;
        }
        td {
            padding: 16px;
            border-bottom: 1px solid #e1e4e8;
            font-size: 0.9em;
        }
        tr.untested { opacity: 0.85; }
        tr:hover { background-color: #fafbfc; }
        
        code {
            background: #f1f8ff;
            color: #0366d6;
            padding: 3px 6px;
            border-radius: 4px;
            font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
        }
        .loading {
            text-align: center;
            padding: 60px;
            color: #586069;
            font-style: italic;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>Runtime Coverage Dashboard</h1>

        <div class="stats">
            <div class="stat-card">
                <div class="stat-value" id="coverage-percentage">-</div>
                <div class="stat-label">Function Coverage</div>
            </div>
            <div class="stat-card">
                <div class="stat-value" id="statement-coverage">-</div>
                <div class="stat-label">Statement Coverage</div>
            </div>
            <div class="stat-card">
                <div class="stat-value" id="branch-coverage">-</div>
                <div class="stat-label">Branch Coverage</div>
            </div>
        </div>

        <div class="controls">
            <button class="btn-primary" onclick="refreshData()">Refresh Data</button>
            <button class="btn-outline" onclick="resetCoverage()">Reset All Metrics</button>
        </div>

        <table id="coverage-table">
            <thead>
                <tr>
                    <th>File</th>
                    <th>Function Name</th>
                    <th>Status</th>
                    <th>Hits</th>
                    <th>Statements</th>
                    <th>Branches</th>
                    <th>Last Active</th>
                </tr>
            </thead>
            <tbody id="coverage-body">
                <tr>
                    <td colspan="7" class="loading">Fetching real-time coverage data...</td>
                </tr>
            </tbody>
        </table>
    </div>

    <script>
        let coverageData = null;

        async function fetchCoverage() {
            try {
                const response = await fetch('/api/coverage');
                coverageData = await response.json();
                updateUI();
            } catch (error) {
                console.error('Failed to fetch coverage:', error);
                document.getElementById('coverage-body').innerHTML = 
                    '<tr><td colspan="7" style="color: #d73a49; text-align: center; padding: 40px;">Connection failures. Ensure the agent is running.</td></tr>';
            }
        }

        function updateUI() {
            if (!coverageData) return;
            const summary = coverageData.summary || {};
            
            const setStat = (id, percentage) => {
                const el = document.getElementById(id);
                const pct = percentage || 0;
                el.textContent = pct.toFixed(1) + '%';
                el.style.color = pct >= 80 ? '#22863a' : pct >= 50 ? '#b08800' : '#d73a49';
                el.parentElement.style.borderTopColor = pct >= 80 ? '#22863a' : pct >= 50 ? '#b08800' : '#d73a49';
            };

            setStat('coverage-percentage', summary.functionCoverage);
            setStat('statement-coverage', summary.statementCoverage);
            setStat('branch-coverage', summary.branchCoverage);

            const metrics = coverageData.metrics || [];
            
            // Table
            const tbody = document.getElementById('coverage-body');
            if (metrics.length === 0) {
                tbody.innerHTML = '<tr><td colspan="7" class="loading">No functions detected yet.</td></tr>';
                return;
            }

            const getBadge = (val) => {
                if (val === undefined) return '<span style="color: #999">N/A</span>';
                const cls = val >= 80 ? 'badge-success' : val >= 50 ? 'badge-warning' : 'badge-danger';
                return \`<span class="badge \${cls}">\${val.toFixed(1)}%</span>\`;
            };

            tbody.innerHTML = metrics
                .sort((a, b) => b.hitCount - a.hitCount)
                .map(m => {
                    const sPct = m.statements ? m.statements.percentage : undefined;
                    const bPct = m.branches ? m.branches.percentage : undefined;
                    const sText = m.statements ? \`\${m.statements.covered} / \${m.statements.total}\` : 'N/A';
                    const bText = m.branches ? \`\${m.branches.covered} / \${m.branches.total}\` : 'N/A';

                    const sTitle = m.statements && m.statements.uncoveredLines?.length > 0 
                        ? 'Uncovered lines: ' + m.statements.uncoveredLines.join(', ') : 'Fully covered';
                    const bTitle = m.branches && m.branches.uncoveredBranches?.length > 0
                        ? 'Uncovered branch lines: ' + m.branches.uncoveredBranches.map(b => b.line).join(', ') : 'Fully covered';

                    return \`
                        <tr class="\${m.isTested ? 'tested' : 'untested'}">
                            <td title="\${m.file}" style="color: #586069; font-size: 0.85em;">\${m.file.split('/').pop()}</td>
                            <td><code>\${m.functionName}</code></td>
                            <td>
                                <span style="font-weight: 600; color: \${m.isTested ? '#22863a' : '#d73a49'}">
                                    \${m.isTested ? '✓ Active' : '✗ Untested'}
                                </span>
                            </td>
                            <td style="font-weight: 700;">\${m.hitCount}</td>
                            <td title="\${sTitle}">
                                <div style="font-weight: 600;">\${sText}</div>
                                <div style="font-size: 0.8em; opacity: 0.6;">\${getBadge(sPct)}</div>
                            </td>
                            <td title="\${bTitle}">
                                <div style="font-weight: 600;">\${bText}</div>
                                <div style="font-size: 0.8em; opacity: 0.6;">\${getBadge(bPct)}</div>
                            </td>
                            <td style="color: #586069; font-size: 0.85em;">\${m.lastHit ? new Date(m.lastHit).toLocaleTimeString() : '---'}</td>
                        </tr>
                    \`;
                })
                .join('');
        }

        async function resetCoverage() {
            if (!confirm('This will wipe all tracked execution data. Continue?')) return;
            try {
                const res = await fetch('/api/reset', { method: 'POST' });
                if (res.ok) fetchCoverage();
            } catch (e) { alert('Reset failed'); }
        }

        function refreshData() { fetchCoverage(); }
        setInterval(fetchCoverage, 10000);
        fetchCoverage();
    </script>
</body>
</html>
        `.trim();
  }

  /**
   * Send JSON response
   */
  private sendJson(res: ServerResponse, statusCode: number, data: any): void {
    res.writeHead(statusCode, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(data, null, 2));
  }
}
