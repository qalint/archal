// JavaScript version for testing
class TestService {
  getMessage() {
    return 'Hello from TestService';
  }

  processInput(input) {
    return input ? input.toUpperCase() : 'No input';
  }

  addNumbers(a, b) {
    return a + b;
  }

  unusedMethod() {
    return 'This should be detected as dead code';
  }
}

module.exports = { TestService };