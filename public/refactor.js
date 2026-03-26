const fs = require('fs');
let code = fs.readFileSync('app.js', 'utf8');

const s = code.indexOf('// Sample products database');
const e = code.indexOf('// ==================== PAGE NAVIGATION ====================');

if (s === -1 || e === -1) {
    console.error("Anchors not found");
    process.exit(1);
}

const replacement = `// Data will be fetched from data.json
let products = [];
let farmers = [];

async function fetchAppData() {
  try {
    const response = await fetch('data.json');
    if (!response.ok) throw new Error('Failed to fetch data.json');
    const data = await response.json();
    products = data.products || [];
    farmers = data.farmers || [];
    console.log('✅ Application data loaded successfully');
  } catch (err) {
    console.error('❌ Error loading application data:', err);
  }
}

`;

code = code.substring(0, s) + replacement + code.substring(e);

code = code.replace("document.addEventListener('DOMContentLoaded', function() {", "document.addEventListener('DOMContentLoaded', async function() {");

code = code.replace("// Load featured products on home page", "await fetchAppData();\\n  // Load featured products on home page");

code = code.replace("(function initCommunity(){", "function initCommunity(){");

code = code.replace("})();\\n\\nfunction handleInsuranceEnquiry", "}\\n\\nfunction handleInsuranceEnquiry");

code = code.replace("if (typeof loadFarmers === 'function') loadFarmers();", "if (typeof loadFarmers === 'function') loadFarmers();\\n  initCommunity();");

fs.writeFileSync('app.js', code);
console.log("Refactor complete.");
