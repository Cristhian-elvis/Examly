# Module assessment

## Question 1

What role does the MCP server play in the MCP agent tool integration?

- Runs the AI agent and processes user prompts directly.
- Manages network connections between multiple agents.
- Hosts tool definitions and makes them available for discovery by the client.

## Question 2

How does an MCP client retrieve available tools from the MCP server?

- By calling session.list_tools() to get the current tool catalog.
- By reading a static JSON file from the server directory.
- By subscribing to server events via a WebSocket connection.

## Question 3

Why should MCP tools be wrapped in async functions on the client-side?

- To allow the agent to wait for user input.
- To enable asynchronous invocation so the agent can call tools without blocking.
- To convert the functions into REST API endpoints automatically.
