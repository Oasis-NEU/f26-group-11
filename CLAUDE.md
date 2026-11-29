# Oasis Project CLAUDE.md

## MCPs and Skills
* Use /ponytail for code. However, do not trust it blindly. If a task is better executed with more engineering, go with that instead.
  * Opt for concise and readable code.
  * Add docstrings to methods and classes that need it.
* Use /orwell-writing for all message responses and prose. Follow the "Learning" output style.


## Testing Conventions

### TDD Workflow
- Always write failing tests BEFORE implementation
- Use AAA pattern: Arrange-Act-Assert
- One assertion per test when possible
- Test names describe behavior: "should_return_empty_when_no_items"

### Test-First Rules
- When I ask for a feature, write tests first
- Tests should FAIL initially (no implementation exists)
- Only after tests are written, implement minimal code to pass