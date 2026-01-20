import { readFileSync } from 'fs';
import Module from 'module';

// Extend Module interface to include _extensions
declare module 'module' {
  interface Module {
    _extensions: { [key: string]: any };
  }
  namespace Module {
    const _extensions: { [key: string]: any };
  }
}
import { CodeInstrumenter } from './instrumenter';
import { CoverageLogger } from './logger';
import { CoverageCollector } from './collector';

export class ModuleHook {
  private instrumenter: CodeInstrumenter;
  private logger: CoverageLogger;
  private originalJsExtension: any;
  private isActive: boolean = false;

  constructor(instrumenter: CodeInstrumenter, logger: CoverageLogger) {
    this.instrumenter = instrumenter;
    this.logger = logger;
  }

  /**
   * Activate the module hook - only if QA_COVERAGE_ENABLED=true
   */
  activate(): void {
    console.log('[HOOK] ModuleHook.activate() called');
    if (this.isActive) {
      console.log('[HOOK] Hook already active, skipping');
      return;
    }

    if (process.env.QA_COVERAGE_ENABLED !== 'true') {
      console.log('[HOOK] QA_COVERAGE_ENABLED not set, skipping instrumentation');
      this.logger.info('QA_COVERAGE_ENABLED not set to true, skipping instrumentation');
      return;
    }

    console.log('[HOOK] Activating runtime coverage instrumentation');
    this.logger.info('Activating runtime coverage instrumentation');

    // Hook into CommonJS module loading
    this.hookCommonJS();

    // For ESM, we'd need to use the newer loader API, but for now
    // we'll focus on CommonJS as it's more common in existing apps
    this.hookESM();

    this.isActive = true;
    this.logger.info('Runtime coverage instrumentation activated');
  }

  /**
   * Hook into CommonJS module loading (.js files)
   */
  private hookCommonJS(): void {
    // Store the original .js extension handler
    this.originalJsExtension = Module._extensions['.js'];

    // Override .js extension loading
    Module._extensions['.js'] = (module: Module, filename: string) => {
      console.log(`[HOOK] Loading JS file: ${filename}`);
      try {
        // Read the original file content
        const originalContent = readFileSync(filename, 'utf-8');

        // Instrument the code
        const instrumentedContent = this.instrumenter.instrumentCode(filename, originalContent);
        if (instrumentedContent !== originalContent) {
          console.log(
            `[HOOK] Instrumented ${filename}, original length: ${originalContent.length}, instrumented length: ${instrumentedContent.length}`
          );
        }

        // Compile and run the instrumented code
        (module as any)._compile(instrumentedContent, filename);
      } catch (error) {
        // Fallback: use original loading mechanism
        this.logger.instrumentationError(filename, error as Error, 'FALLBACK_TO_ORIGINAL_LOADER');
        if (this.originalJsExtension) {
          this.originalJsExtension(module, filename);
        }
      }
    };
  }

  /**
   * Hook into ESM module loading (basic implementation)
   * Note: Full ESM support would require using the Loader API in Node 16+
   */
  private hookESM(): void {
    // For now, we'll rely on CommonJS instrumentation
    // Full ESM support would require implementing a custom loader
    // using the --loader flag or the newer import hooks
    this.logger.info('ESM instrumentation not fully implemented - focusing on CommonJS');
  }

  /**
   * Deactivate the module hook
   */
  deactivate(): void {
    if (!this.isActive) {
      return;
    }

    // Restore original .js extension handler
    if (this.originalJsExtension) {
      Module._extensions['.js'] = this.originalJsExtension;
    }

    this.isActive = false;
    this.logger.info('Runtime coverage instrumentation deactivated');
  }

  /**
   * Check if the hook is active
   */
  isHookActive(): boolean {
    return this.isActive;
  }
}
