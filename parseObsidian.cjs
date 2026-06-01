const fs = require('fs');
const path = require('path');

const vaultPath = '/Users/prabhdeepsingh/Obsidian';
const outputPath = path.join(__dirname, 'data.json');

const nodes = new Map();
const links = [];

// ─── GROUP ASSIGNMENT BY FOLDER ──────────────────────────────────────────
// Each brain/section gets a distinct group number for color-coding in the graph.
const BRAIN_GROUPS = {
    'Claude Brain': 1,
    'GitHub Brain': 2,
    'Google Brain': 3,
    'ChatGPT Brain': 4,
    'Sessions': 5,
    'Decisions': 6,
    'Projects': 7,
    'Patterns': 8,
    'Knowledge': 9,
    'Takeout': 10,
    'graphify-out': 11,
};

function getGroup(filePath) {
    const parts = filePath.replace(vaultPath, '').split('/').filter(Boolean);
    // Check top-level folder
    for (const folder of parts) {
        if (BRAIN_GROUPS[folder] !== undefined) {
            return BRAIN_GROUPS[folder];
        }
    }
    // Also check parent directory for nested files (e.g., Topics/ inside ChatGPT Brain/)
    if (parts.length >= 2) {
        const parent = parts[0];
        if (BRAIN_GROUPS[parent] !== undefined) {
            return BRAIN_GROUPS[parent];
        }
    }
    return 0; // Root-level files get group 0
}

function getNodeVal(filePath, content) {
    // Give larger size to files with more content or more links
    const linkCount = (content.match(/\[\[/g) || []).length;
    const charLen = content.length;
    
    if (charLen > 50000) return 2.5;
    if (charLen > 10000) return 2.0;
    if (charLen > 5000) return 1.5;
    if (linkCount > 50) return 2.0;
    if (linkCount > 20) return 1.5;
    return 1.0;
}

function traverseDirectory(dir) {
    const files = fs.readdirSync(dir);

    for (const file of files) {
        if (file.startsWith('.') || file === 'node_modules') continue;

        const fullPath = path.join(dir, file);
        const stat = fs.statSync(fullPath);

        if (stat.isDirectory()) {
            traverseDirectory(fullPath);
        } else if (file.endsWith('.md')) {
            processFile(fullPath, file);
        }
    }
}

function processFile(filePath, fileName) {
    const nodeName = fileName.replace('.md', '');
    const content = fs.readFileSync(filePath, 'utf-8');
    const group = getGroup(filePath);
    
    // Add the current file as a node
    if (!nodes.has(nodeName)) {
        nodes.set(nodeName, {
            id: nodeName,
            group: group,
            val: getNodeVal(filePath, content)
        });
    } else {
        nodes.get(nodeName).val += 0.5;
    }

    // Find all Obsidian links [[Link Name]] or [[Link Name|Display Text]]
    const linkRegex = /\[\[(.*?)\]\]/g;
    let match;

    while ((match = linkRegex.exec(content)) !== null) {
        let targetName = match[1];
        
        // Handle aliases like [[Real Note|Alias Text]]
        if (targetName.includes('|')) {
            targetName = targetName.split('|')[0];
        }
        
        // Handle headings like [[Note#Heading]]
        if (targetName.includes('#')) {
            targetName = targetName.split('#')[0];
        }

        // Skip nodes that look like code fragments (quotes, special chars, JSON keys)
        if (/['"(){}[\],;:=<>]/.test(targetName)) continue;
        // Skip purely numeric nodes
        if (/^\d+([.,]\d+)?$/.test(targetName)) continue;
        // Skip hex color codes
        if (/^#?[0-9a-fA-F]{6}$/.test(targetName)) continue;
        // Skip very short nodes (1-2 chars)
        if (targetName.length <= 2) continue;

        // Add target node if it doesn't exist
        if (!nodes.has(targetName)) {
            nodes.set(targetName, {
                id: targetName,
                group: group, // Inherit group from source
                val: 0.8
            });
        } else {
             nodes.get(targetName).val += 0.3;
        }

        // Create the link
        links.push({
            source: nodeName,
            target: targetName
        });
    }
    
    // Extract #tag tags for additional linking
    const tagRegex = /#([a-zA-Z0-9_-]+)/g;
    let tagMatch;
    while ((tagMatch = tagRegex.exec(content)) !== null) {
        const tagName = tagMatch[1];
        // Skip common markdown tags
        if (['chatgpt', 'brain-map'].includes(tagName)) continue;
        // Skip hex color codes (e.g., #0056b3, #ff0000)
        if (/^[0-9a-fA-F]{6}$/.test(tagName)) continue;
        // Skip purely numeric tags
        if (/^\d+$/.test(tagName)) continue;
        // Skip very short tags (1-2 chars)
        if (tagName.length <= 2) continue;
        
        // Link to a virtual tag node
        if (!nodes.has(tagName)) {
            nodes.set(tagName, {
                id: tagName,
                group: group,
                val: 0.5
            });
        }
        
        links.push({
            source: nodeName,
            target: tagName
        });
    }
}

console.log('Parsing Obsidian Vault...');
try {
    traverseDirectory(vaultPath);
    
    const graphData = {
        nodes: Array.from(nodes.values()),
        links: links
    };

    fs.writeFileSync(outputPath, JSON.stringify(graphData, null, 2));
    console.log(`Successfully parsed ${nodes.size} nodes and ${links.length} links.`);
    console.log(`Data saved to ${outputPath}`);
    
    // Print group distribution
    const groupCounts = {};
    graphData.nodes.forEach(n => {
        groupCounts[n.group] = (groupCounts[n.group] || 0) + 1;
    });
    console.log('\nGroup distribution:');
    Object.entries(groupCounts).sort((a, b) => a[0] - b[0]).forEach(([g, c]) => {
        const name = Object.entries(BRAIN_GROUPS).find(([,v]) => v === parseInt(g))?.[0] || 
                     Object.entries(BRAIN_GROUPS).find(([,v]) => v === parseInt(g))?.[0] || 'Root';
        console.log(`  Group ${g} (${name}): ${c} nodes`);
    });
} catch (error) {
    console.error('Error parsing vault:', error);
}
