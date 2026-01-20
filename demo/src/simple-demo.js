// JavaScript demo that requires a module
console.log('Demo app starting...');

// Require the module after agent is loaded
const { TestService } = require('./test-service.js');

const service = new TestService();

// Call some functions to generate coverage
console.log(service.getMessage());
console.log(service.processInput('test input'));
console.log(service.addNumbers(5, 10));

// Call console.log a few more times to test our mock instrumentation
console.log('Additional log message');
console.log('Another log message');

// Don't call unusedMethod to test dead code detection

setTimeout(() => {
  console.log('Demo app completed');

  // Try to access coverage data
  if (global.__qa_coverage_agent__) {
    const collector = global.__qa_coverage_agent__.collector;
    if (collector) {
      const metrics = collector.getAllMetrics();
      const stats = collector.getStats();
      console.log('Coverage Stats:', stats);
      console.log('Coverage Metrics:', metrics.length, 'functions tracked');
      metrics.forEach(metric => {
        console.log(`  ${metric.file}:${metric.functionName} (line ${metric.line}) - ${metric.hitCount} hits`);
      });
    }
  }

  process.exit(0);
}, 500);