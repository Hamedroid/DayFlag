// Shared by the browser tests. BROWSER picks chromium, firefox or webkit; APP picks another file to test.
const path = require('path'), playwright = require('playwright');
const name = process.env.BROWSER || 'chromium';
if (!['chromium', 'firefox', 'webkit'].includes(name)) throw new Error(`Unknown BROWSER: ${name}`);
module.exports = { launch: () => playwright[name].launch(), file: path.resolve(process.env.APP || path.join(__dirname, '../app/index.html')) };
