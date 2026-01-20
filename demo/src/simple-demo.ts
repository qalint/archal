// Simple demo without external dependencies
export class SimpleService {
  getData(): string {
    return 'Hello from SimpleService';
  }

  processData(input: string): string {
    if (input.length > 0) {
      return input.toUpperCase();
    }
    return 'No input provided';
  }

  calculateSum(a: number, b: number): number {
    return a + b;
  }

  // This function should never be called - for testing dead code detection
  unusedFunction(): void {
    console.log('This function is never called');
  }
}

// Main execution
const service = new SimpleService();
console.log('Demo app starting...');

// Call some functions to generate coverage
console.log(service.getData());
console.log(service.processData('test input'));
console.log(service.calculateSum(5, 10));

// Print coverage data if available
setTimeout(() => {
  console.log('Demo app completed');

  // Try to access coverage data
  if ((global as any).__qa_coverage_agent__) {
    const collector = (global as any).__qa_coverage_agent__.collector;
    if (collector) {
      const metrics = collector.getAllMetrics();
      const stats = collector.getStats();
      console.log('Coverage Stats:', stats);
      console.log('Coverage Metrics:', metrics.length, 'functions tracked');
      metrics.forEach((metric: any) => {
        console.log(`  ${metric.file}:${metric.functionName} (line ${metric.line}) - ${metric.hitCount} hits`);
      });
    }
  }

  process.exit(0);
}, 1000);