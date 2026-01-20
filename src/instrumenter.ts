import * as istanbul from 'istanbul-lib-instrument';

import { CoverageCollector } from './collector';
import { CoverageLogger } from './logger';
import { SourceMapReader } from './source-map-reader';

// Extend global interface for coverage tracking
declare global {
  var __qa_coverage_tracker__: CoverageCollector;
}

export class CodeInstrumenter {
  private collector: CoverageCollector;
  private logger: CoverageLogger;

  constructor(collector: CoverageCollector, logger: CoverageLogger) {
    this.collector = collector;
    this.logger = logger;
  }

  /**
   * Instrument JavaScript code with coverage tracking using real istanbul
   */
  instrumentCode(jsFilePath: string, jsContent: string): string {
    try {
      // Check if this file should be instrumented
      if (!SourceMapReader.shouldInstrument(jsFilePath)) {
        return jsContent;
      }

      console.log(`[INSTRUMENTER] Instrumenting file: ${jsFilePath}`);
      this.logger.info(`Instrumenting file: ${jsFilePath}`);

      // Skip if content is too large (potential memory issue)
      if (jsContent.length > 1024 * 1024) {
        // 1MB limit
        this.logger.warn(`Skipping instrumentation of large file: ${jsFilePath}`, {
          size: jsContent.length
        });
        return jsContent;
      }

      // Get source map for proper line mapping
      const sourceMap = SourceMapReader.getSourceMap(jsFilePath, jsContent);

      // For other files, use istanbul with enhanced coverage tracking
      const istanbulInstrumenter = istanbul.createInstrumenter({
        coverageVariable: '__qa_coverage__',
        produceSourceMap: true,
        autoWrap: true,
        esModules: false,
        compact: false
      });

      // For all files, use istanbul + our enhanced tracking
      console.log(`[INSTRUMENTER] Using Istanbul instrumentation`);
      const instrumentedCode = istanbulInstrumenter.instrumentSync(jsContent, jsFilePath);

      // Add enhanced tracking code that captures statement/branch coverage
      const trackingCode = `
if (typeof global !== 'undefined' && typeof __qa_coverage__ !== 'undefined') {
  global.__qa_coverage__ = global.__qa_coverage__ || {};
  Object.assign(global.__qa_coverage__, __qa_coverage__);
}
`;
      const finalCode = instrumentedCode + '\n' + trackingCode;

      this.logger.instrumentationSuccess(jsFilePath);

      return finalCode;
    } catch (error) {
      this.logger.instrumentationError(
        jsFilePath,
        error as Error,
        'FALLBACK_TO_UNINSTRUMENTED_MODULE'
      );
      // Return original uninstrumented code to ensure app still runs
      return jsContent;
    }
  }

  /**
   * Set up the global coverage tracker reference
   */
  setupGlobalTracker(): void {
    (global as any).__qa_coverage_tracker__ = this.collector;
  }
}
