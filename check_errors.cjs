const fs = require('fs');
const jsdom = require("jsdom");
const { JSDOM } = jsdom;
const html = fs.readFileSync('public/index.html', 'utf8');

const virtualConsole = new jsdom.VirtualConsole();
virtualConsole.on("error", (err) => { console.log("JS Error: ", err); });
virtualConsole.on("jsdomError", (err) => { console.log("JSDOM Error: ", err.message); });

const dom = new JSDOM(html, { 
    runScripts: "dangerously", 
    virtualConsole, 
    resources: "usable" 
});
setTimeout(() => {
    console.log("Check complete.");
    process.exit(0);
}, 2000);
