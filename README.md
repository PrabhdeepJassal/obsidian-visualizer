# Obsidian Visualizer

A dynamic knowledge graph visualizer for your Obsidian vault.

## Prerequisites

- [Node.js](https://nodejs.org/) (for parsing vault data)
- [Python 3](https://www.python.org/) (for serving the visualization)

## Quick Start

### 1. Parse your Obsidian Vault
Before starting the visualizer, you need to generate the graph data from your vault.

```bash
node parseObsidian.cjs
```
*Note: Ensure the `vaultPath` in `parseObsidian.cjs` points to your Obsidian vault directory.*

### 2. Start the Local Server
Serve the visualization using a local web server.

```bash
python3 -m http.server 8001
```

### 3. View the Visualization
Open your browser and navigate to:
[http://localhost:8001](http://localhost:8001)

## Project Structure

- `index.html`: The main visualization interface using HTML5 Canvas and D3-like physics.
- `parseObsidian.cjs`: A Node.js script that traverses your vault and generates `data.json`.
- `data.json`: The generated graph data (nodes and links).
- `check_errors.cjs`: A utility for checking runtime errors in the visualization (requires `jsdom`).
