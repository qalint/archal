import { readFileSync, existsSync } from 'fs';
import { FunctionMetric, CoverageStats } from './types';
import { CoverageLogger } from './logger';

export class CoverageCollector {
  private metrics: Map<string, FunctionMetric> = new Map();
  private discoveredFunctions: Set<string> = new Set(); // Track all discovered functions
  private logger: CoverageLogger;
  private memoryLimitBytes: number = 100 * 1024 * 1024; // 100MB
  private fileContentCache: Map<string, string[]> = new Map();

  constructor(logger: CoverageLogger) {
    this.logger = logger;
  }

  /**
   * Generate a unique key for a function metric
   */
  private generateKey(file: string, functionName: string, line: number): string {
    return `${file}:${functionName}:${line}`;
  }

  /**
   * Discover a function (add to known functions list)
   */
  discoverFunction(file: string, functionName: string, line: number): void {
    if (this.isNoiseFunction(functionName)) return;
    const key = this.generateKey(file, functionName, line);
    this.discoveredFunctions.add(key);

    // If not already in metrics, add it with 0 hits
    if (!this.metrics.has(key)) {
      this.metrics.set(key, {
        file,
        functionName,
        line,
        hitCount: 0,
        lastHit: new Date(0), // Never executed
        isTested: false
      });
    }
  }

  /**
   * Record a function hit
   */
  recordHit(file: string, functionName: string, line: number): void {
    if (this.isNoiseFunction(functionName)) return;
    const key = this.generateKey(file, functionName, line);

    // Check memory usage before adding
    if (this.getMemoryUsage() > this.memoryLimitBytes) {
      this.logger.warn('Memory limit exceeded, stopping coverage collection', {
        memoryUsage: this.getMemoryUsage(),
        limit: this.memoryLimitBytes
      });
      return;
    }

    const existing = this.metrics.get(key);
    if (existing) {
      existing.hitCount++;
      existing.lastHit = new Date();
      existing.isTested = true;
    } else {
      // Function wasn't discovered yet, add it now
      this.metrics.set(key, {
        file,
        functionName,
        line,
        hitCount: 1,
        lastHit: new Date(),
        isTested: true
      });
    }
  }

  /**
   * Record a function hit only if it's new (for periodic collection)
   */
  recordHitOnce(file: string, functionName: string, line: number): void {
    const key = this.generateKey(file, functionName, line);

    // Only record if this is the first time we've seen this function
    if (!this.metrics.has(key)) {
      this.recordHit(file, functionName, line);
    }
  }

  /**
   * Check if a function name is considered 'noise' (boilerplate)
   */
  private isNoiseFunction(name: string): boolean {
    return (
      name === 'constructor' ||
      name.includes('.constructor') ||
      name.startsWith('__') ||
      name === '(anonymous)' || // istanbul fallback
      name === 'exports.' + name // CommonJS noise
    );
  }

  /**
   * Get all metrics as an array, filtered for real code
   */
  getAllMetrics(): FunctionMetric[] {
    return Array.from(this.metrics.values()).filter((m) => !this.isNoiseFunction(m.functionName));
  }

  /**
   * Get metrics for a specific file
   */
  getMetricsForFile(file: string): FunctionMetric[] {
    return this.getAllMetrics().filter((metric) => metric.file === file);
  }

  /**
   * Reset all metrics
   */
  reset(): void {
    this.metrics.clear();
    this.logger.info('Coverage metrics reset');
  }

  /**
   * Get current memory usage of the metrics map
   */
  private getMemoryUsage(): number {
    let totalBytes = 0;

    for (const [key, metric] of this.metrics) {
      // Estimate bytes for each component
      totalBytes += key.length * 2; // key string (UTF-16 = 2 bytes per char)
      totalBytes += metric.file.length * 2; // file path
      totalBytes += metric.functionName.length * 2; // function name
      totalBytes += 8; // line number (64-bit)
      totalBytes += 8; // hitCount (64-bit)
      totalBytes += 8; // Date object reference
      totalBytes += 50; // overhead for object structure
    }

    return totalBytes;
  }

  /**
   * Resolve a better name for anonymous functions by reading source files
   */
  private resolveFunctionName(filePath: string, line: number, originalName: string): string {
    const isAnonymous = !originalName || originalName.includes('anonymous');
    const isConstructor = originalName === 'constructor';

    if (!isAnonymous && !isConstructor) {
      return originalName;
    }

    try {
      if (!existsSync(filePath)) return originalName;

      let lines = this.fileContentCache.get(filePath);
      if (!lines) {
        const content = readFileSync(filePath, 'utf-8');
        lines = content.split('\n');
        this.fileContentCache.set(filePath, lines);
      }

      // Try current line and previous line for matching
      const candidates = [
        lines[line - 1]?.trim() || '',
        line > 1 ? lines[line - 2]?.trim() || '' : ''
      ];

      for (const lineText of candidates) {
        // Pattern 1: Express routes/middleware: app.get('/path', ...) or router.use(...)
        const routeMatch = lineText.match(
          /(?:app|router|route)\.(get|post|put|delete|patch|use)\(['"]([^'"]+)['"]/i
        );
        if (routeMatch) {
          return `${routeMatch[1].toUpperCase()} ${routeMatch[2]}`;
        }

        // Pattern 1.1: Global middleware: app.use((req, res) => {
        if (lineText.match(/(?:app|router)\.use\(/)) {
          return 'Middleware Handler';
        }

        // Pattern 1.2: Server listen: app.listen(port, () => {
        if (lineText.match(/\.listen\(/)) {
          return 'Server Start Handler';
        }

        // Pattern 2: Class methods: getAllUsers() { or constructor() {
        const methodMatch = lineText.match(/^([a-zA-Z0-9_]+)\s*\([^)]*\)\s*{/);
        if (methodMatch) {
          const name = methodMatch[1];
          if (name === 'constructor') {
            for (let i = line - 2; i >= 0 && i >= line - 50; i--) {
              const classMatch = lines[i].match(/class\s+([a-zA-Z0-9_]+)/);
              if (classMatch) return `${classMatch[1]}.constructor`;
            }
          }
          return name;
        }

        // Pattern 3: Variable assignment: const name = () => {
        const varMatch = lineText.match(/(?:const|let|var)\s+([a-zA-Z0-9_]+)\s*=/);
        if (varMatch) return varMatch[1];

        // Pattern 4: Object property: name: () => {
        const propMatch = lineText.match(/^([a-zA-Z0-9_]+)\s*:/);
        if (propMatch) return propMatch[1];
      }
    } catch (e) {
      // Fallback handled below
    }

    // Smart Fallback: if still anonymous, include line number for easier identification
    if (isAnonymous) {
      return `Anonymous (Line ${line})`;
    }

    return originalName;
  }

  /**
   * Sync metrics with global Istanbul coverage data
   */
  syncFromIstanbul(): void {
    if (typeof global === 'undefined' || !(global as any).__qa_coverage__) {
      return;
    }

    const coverage = (global as any).__qa_coverage__;
    Object.keys(coverage).forEach((filePath) => {
      const fileCov = coverage[filePath];
      const fnMap = fileCov.fnMap || {};
      const f = fileCov.f || {};
      const s = fileCov.s || {};
      const statementMap = fileCov.statementMap || {};
      const b = fileCov.b || {};
      const branchMap = fileCov.branchMap || {};

      Object.keys(fnMap).forEach((fnId) => {
        const fnMeta = fnMap[fnId];
        const line = fnMeta.decl?.start?.line || fnMeta.loc?.start?.line || 1;
        const functionName = this.resolveFunctionName(filePath, line, fnMeta.name);
        const hits = f[fnId] || 0;

        // Use discoverFunction to ensure it exists in metrics
        this.discoverFunction(filePath, functionName, line);

        const key = this.generateKey(filePath, functionName, line);
        const metric = this.metrics.get(key);

        if (metric) {
          // Update hit count
          if (hits > 0 && metric.hitCount === 0) {
            metric.lastHit = new Date(); // Approximate time
          }
          metric.hitCount = hits;
          metric.isTested = hits > 0;

          // Calculate statement coverage for this function scope
          const fnStartLine = fnMeta.loc?.start?.line;
          const fnEndLine = fnMeta.loc?.end?.line;

          if (fnStartLine && fnEndLine) {
            let totalStatements = 0;
            let coveredStatements = 0;

            Object.keys(statementMap).forEach((sId) => {
              const stmtMeta = statementMap[sId];
              const stmtStart = stmtMeta.start?.line;
              if (stmtStart >= fnStartLine && stmtStart <= fnEndLine) {
                totalStatements++;
                if (s[sId] > 0) {
                  coveredStatements++;
                }
              }
            });

            if (totalStatements > 0) {
              const uncoveredLines: number[] = [];
              Object.keys(statementMap).forEach((sId) => {
                const stmtMeta = statementMap[sId];
                const stmtStart = stmtMeta.start?.line;
                if (stmtStart >= fnStartLine && stmtStart <= fnEndLine && s[sId] === 0) {
                  if (!uncoveredLines.includes(stmtStart)) {
                    uncoveredLines.push(stmtStart);
                  }
                }
              });

              metric.statements = {
                total: totalStatements,
                covered: coveredStatements,
                percentage: (coveredStatements / totalStatements) * 100,
                uncoveredLines
              };
            }

            // Calculate branch coverage for this function scope
            let totalBranches = 0;
            let coveredBranches = 0;

            Object.keys(branchMap).forEach((bId) => {
              const branchMeta = branchMap[bId];
              // branchMeta.loc might be undefined, verify structure usually has locations array or similar
              // Actually istanbul branchMap has 'locations' array for each branch choice
              // We usually check if the *start* of the branch structure is in the function
              const branchLine = branchMeta.line || branchMeta.loc?.start?.line;

              if (branchLine >= fnStartLine && branchLine <= fnEndLine) {
                const branchHits = b[bId] || []; // array of hits
                totalBranches += branchHits.length;
                coveredBranches += branchHits.filter((h: number) => h > 0).length;
              }
            });

            if (totalBranches > 0) {
              const uncoveredBranches: any[] = [];
              Object.keys(branchMap).forEach((bId) => {
                const branchMeta = branchMap[bId];
                const branchLine = branchMeta.line || branchMeta.loc?.start?.line;
                if (branchLine >= fnStartLine && branchLine <= fnEndLine) {
                  const branchHits = b[bId] || [];
                  const hasUncovered = branchHits.some((h: number) => h === 0);
                  if (hasUncovered) {
                    uncoveredBranches.push({
                      line: branchLine,
                      type: branchMeta.type || 'unknown'
                    });
                  }
                }
              });

              metric.branches = {
                total: totalBranches,
                covered: coveredBranches,
                percentage: (coveredBranches / totalBranches) * 100,
                uncoveredBranches
              };
            }
          }
        }
      });
    });
  }

  /**
   * Get coverage statistics
   */
  getStats(): CoverageStats {
    // Sync with latest runtime data before calculating stats
    this.syncFromIstanbul();

    const metrics = this.getAllMetrics();
    const testedFunctions = metrics.filter((m) => m.isTested).length;
    const totalFunctions = metrics.length;
    const totalHits = metrics.reduce((sum, metric) => sum + metric.hitCount, 0);
    const functionCoverage = totalFunctions > 0 ? (testedFunctions / totalFunctions) * 100 : 0;

    // Calculate enhanced metrics
    const totalStatements = metrics.reduce((sum, m) => sum + (m.statements?.total || 0), 0);
    const coveredStatements = metrics.reduce((sum, m) => sum + (m.statements?.covered || 0), 0);
    const totalBranches = metrics.reduce((sum, m) => sum + (m.branches?.total || 0), 0);
    const coveredBranches = metrics.reduce((sum, m) => sum + (m.branches?.covered || 0), 0);

    // Find latest activity more efficiently
    let maxTime = 0;
    for (const metric of metrics) {
      if (metric.isTested) {
        const time = metric.lastHit.getTime();
        if (time > maxTime) {
          maxTime = time;
        }
      }
    }
    const lastActivity = maxTime > 0 ? new Date(maxTime) : null;

    return {
      totalFunctions,
      testedFunctions,
      totalHits,
      functionCoverage,
      statementCoverage: totalStatements > 0 ? (coveredStatements / totalStatements) * 100 : 0,
      branchCoverage: totalBranches > 0 ? (coveredBranches / totalBranches) * 100 : 0,
      totalStatements,
      coveredStatements,
      totalBranches,
      coveredBranches,
      memoryUsage: this.getMemoryUsage(),
      lastActivity
    };
  }
}
