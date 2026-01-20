import 'source-map-support/register';
import { CoverageLogger } from './logger';
import { CoverageCollector } from './collector';
import { CodeInstrumenter } from './instrumenter';
import { ModuleHook } from './module-hook';
import { CoverageServer } from './server';

// Check if already loaded (prevent double loading)
console.log('[AGENT] Initializing runtime coverage agent...');
if (!(global as any).__qa_coverage_agent_loaded__) {
  (global as any).__qa_coverage_agent_loaded__ = true;
  console.log('[AGENT] Coverage agent activated');

  // Initialize components
  const logger = new CoverageLogger();
  const collector = new CoverageCollector(logger);
  const instrumenter = new CodeInstrumenter(collector, logger);
  const moduleHook = new ModuleHook(instrumenter, logger);
  const server = new CoverageServer(collector, logger);

  // Set up global tracker reference
  instrumenter.setupGlobalTracker();

  // Activate the module hook
  moduleHook.activate();

  // Start the coverage server
  server.start();

  // Export for potential programmatic use
  (global as any).__qa_coverage_agent__ = {
    logger,
    collector,
    instrumenter,
    moduleHook,
    server
  };

  // Graceful shutdown
  process.on('SIGINT', () => {
    logger.info('Shutting down coverage agent');
    server.stop();
    moduleHook.deactivate();
    process.exit(0);
  });

  process.on('SIGTERM', () => {
    logger.info('Shutting down coverage agent');
    server.stop();
    moduleHook.deactivate();
    process.exit(0);
  });
}

// Export for potential programmatic use
export { CoverageLogger, CoverageCollector, CodeInstrumenter, ModuleHook, CoverageServer };
