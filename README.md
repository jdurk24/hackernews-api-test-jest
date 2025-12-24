# Hacker News API Tests

Automated tests for the Hacker News API using TypeScript and Jest.

## API Documentation

This test suite uses the [Hacker News Firebase API](https://github.com/HackerNews/API):
- Base URL: `https://hacker-news.firebaseio.com/v0`
- No authentication required
- Returns JSON data

## Installation

```bash
npm install
```

## Running Tests

```bash
# Run all tests
npm test

# Run in watch mode
npm run test:watch

# Run with verbose output
npm run test:verbose
```

## Test Coverage

### Comments
- ✅ Retrieves top comment from top story
- ✅ Gets all first-level comments from a story
- ✅ Finds highest-scored comment
- ✅ Validates comment structure and content
- ✅ Handles nested comments (replies)
- ✅ Filters deleted/dead comments
- ✅ Performance testing for comment fetching
