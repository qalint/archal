import { writeFileSync, appendFileSync, existsSync } from 'fs';
import { join } from 'path';

export interface LogEntry {
  timestamp: string;
  level: 'INFO' | 'WARN' | 'ERROR';
  file?: string;
  error?: string;
  action?: string;
  message?: string;
  [key: string]: any;
}

export class CoverageLogger {
  private logFile: string;

  constructor(logFileName = 'coverage-agent.error.log') {
    this.logFile = join(process.cwd(), logFileName);
  }

  private writeLog(entry: LogEntry): void {
    try {
      const logLine = JSON.stringify(entry) + '\n';
      if (!existsSync(this.logFile)) {
        writeFileSync(this.logFile, logLine);
      } else {
        appendFileSync(this.logFile, logLine);
      }
    } catch (error) {
      // Last resort - if we can't write to the log file, we need to be silent
      // to avoid interfering with the main application
    }
  }

  info(message: string, extra?: Record<string, any>): void {
    this.writeLog({
      timestamp: new Date().toISOString(),
      level: 'INFO',
      message,
      ...extra
    });
  }

  warn(message: string, extra?: Record<string, any>): void {
    this.writeLog({
      timestamp: new Date().toISOString(),
      level: 'WARN',
      message,
      ...extra
    });
  }

  error(error: string | Error, extra?: Record<string, any>): void {
    const errorMessage = error instanceof Error ? error.message : error;
    this.writeLog({
      timestamp: new Date().toISOString(),
      level: 'ERROR',
      error: errorMessage,
      ...extra
    });
  }

  instrumentationError(file: string, error: Error, action: string): void {
    this.writeLog({
      timestamp: new Date().toISOString(),
      level: 'ERROR',
      file,
      error: error.message,
      action
    });
  }

  instrumentationSuccess(file: string, functionCount?: number): void {
    this.writeLog({
      timestamp: new Date().toISOString(),
      level: 'INFO',
      file,
      action: 'INSTRUMENTATION_SUCCESS',
      ...(functionCount && { functionCount })
    });
  }
}
