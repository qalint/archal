export interface FunctionMetric {
  file: string; // e.g., "src/services/user.service.ts"
  functionName: string; // e.g., "validateEmail"
  line: number; // Original TS line number
  hitCount: number; // Incremental
  lastHit: Date; // Timestamp of last execution
  isTested: boolean; // Whether function has been executed at least once

  // NEW: Statement & Branch Coverage
  statements?: StatementCoverage;
  branches?: BranchCoverage;
}

export interface StatementCoverage {
  total: number;
  covered: number;
  percentage: number;
  uncoveredLines: number[];
}

export interface BranchCoverage {
  total: number;
  covered: number;
  percentage: number;
  uncoveredBranches: BranchInfo[];
}

export interface BranchInfo {
  line: number;
  type: 'if' | 'switch' | 'ternary' | 'logical';
  condition: string;
  branches: {
    index: number;
    covered: boolean;
    description: string;
  }[];
}

export interface CoverageStats {
  totalFunctions: number; // Total discovered functions
  testedFunctions: number; // Functions that have been executed
  totalHits: number; // Total execution count across all functions
  functionCoverage: number; // (testedFunctions / totalFunctions) * 100
  statementCoverage: number;
  branchCoverage: number;
  totalStatements?: number;
  coveredStatements?: number;
  totalBranches?: number;
  coveredBranches?: number;
  memoryUsage: number;
  lastActivity: Date | null;
}

export interface SourceMapData {
  version: number;
  sources: string[];
  names: string[];
  mappings: string;
  file?: string;
  sourceRoot?: string;
  sourcesContent?: string[];
}
