const fs = require('fs');
let code = fs.readFileSync('app.js', 'utf8');

// 1. Update WhatsApp phone number
code = code.replace("const phone = '919873214238';", "const phone = '919019944302';");

// 2. Insert applyRoleBasedUI method after PAGE NAVIGATION region
const applyRoleFunc = `
// ==================== ROLE BASED UI ====================
function applyRoleBasedUI(userType) {
  const isFarmer = userType === 'farmer';
  const isBuyer = userType === 'buyer';
  const isAdmin = userType === 'admin';

  // Toggle visibility of specific navbar links
  const toggleVisibility = (id, show) => {
    const el = document.getElementById(id);
    if (el) el.style.display = show ? 'var(--display-type, inline-block)' : 'none';
  };

  // Farmer specific links
  toggleVisibility('navSell', isFarmer);
  toggleVisibility('navDashboard', isFarmer);
  toggleVisibility('navInsurance', isFarmer);
  toggleVisibility('navLoans', isFarmer);

  // Buyer generic links
  toggleVisibility('navBuy', true); // everyone can buy
  toggleVisibility('navWeather', true);
  toggleVisibility('navPrices', true);
}
`;
code = code.replace('function showSection(sectionId) {', applyRoleFunc + '\nfunction showSection(sectionId) {');

// 3. Update auth state listener to call applyRoleBasedUI()
code = code.replace('updateUserGreeting();', 'updateUserGreeting();\n        applyRoleBasedUI(currentUserType);');

// 4. Update login redirect
const newLoginRedirect = `
    const targetSection = currentUserType === 'farmer' ? 'dashboard' : 'buy';
    showSection(targetSection);
`;
code = code.replace("showSection('home'); // from login (doAuth)", newLoginRedirect); // Wait, login has showSection('home');
// We need replacing exact strings
code = code.replace(/toggleLoginModal\(\);\s*showSection\('home'\);/g, "toggleLoginModal();\n    const targetSection = currentUserType === 'farmer' ? 'dashboard' : 'buy';\n    showSection(targetSection);");

fs.writeFileSync('app.js', code);
console.log('Successfully applied role-based UI and WhatsApp updates to app.js');
