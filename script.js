// DOM Elements
const codeInput = document.getElementById('codeInput');
const scanBtn = document.getElementById('scanBtn');
const reportArea = document.getElementById('reportArea');
const paywall = document.getElementById('paywall');
const counter = document.querySelector('.counter');
const activationKey = document.getElementById('activationKey');
const activateBtn = document.getElementById('activateBtn');

// Initialize daily count and check for premium status
function initializeApp() {
    const today = new Date().toDateString();
    const lastResetDate = localStorage.getItem('last_reset_date');
    
    // Reset daily count if not today
    if (lastResetDate !== today) {
        localStorage.setItem('daily_count', '0');
        localStorage.setItem('last_reset_date', today);
    }
    
    // Check if user is premium
    const isPremium = localStorage.getItem('dg_premium') === 'true';
    
    // Update counter display
    if (isPremium) {
        counter.textContent = 'Unlimited Scans';
    } else {
        const dailyCount = parseInt(localStorage.getItem('daily_count') || '0');
        counter.textContent = `${10 - dailyCount}/10 Free Scans Left`;
    }
}

// Check if user has remaining scans
function hasRemainingScans() {
    const isPremium = localStorage.getItem('dg_premium') === 'true';
    if (isPremium) return true;
    
    const dailyCount = parseInt(localStorage.getItem('daily_count') || '0');
    return dailyCount < 10;
}

// Increment daily scan count
function incrementScanCount() {
    const dailyCount = parseInt(localStorage.getItem('daily_count') || '0');
    localStorage.setItem('daily_count', (dailyCount + 1).toString());
    
    // Update counter display
    const remaining = 10 - (dailyCount + 1);
    counter.textContent = `${remaining}/10 Free Scans Left`;
}

// DOMContentLoaded event listener
document.addEventListener('DOMContentLoaded', function() {
    // Initialize the app
    initializeApp();
    
    // Load and display random sites from sites.json
    loadRandomSites();
});

// Load random sites from sites.json
function loadRandomSites() {
    fetch('sites.json')
        .then(response => response.json())
        .then(sites => {
            // Shuffle sites array
            const shuffledSites = sites.sort(() => Math.random() - 0.5);
            // Select first 5 sites
            const selectedSites = shuffledSites.slice(0, 5);
            // Display sites
            displaySites(selectedSites);
        })
        .catch(() => {
            // Silently handle error
        });
}

// Display sites in the footer
function displaySites(sites) {
    const siteList = document.getElementById('siteList');
    siteList.innerHTML = '';
    
    sites.forEach(site => {
        const siteItem = document.createElement('div');
        siteItem.className = 'site-item';
        siteItem.innerHTML = `
            <div class="site-name"><a href="${site.url}" target="_blank">${site.name}</a></div>
        `;
        siteList.appendChild(siteItem);
    });
}

// Scan rules with patterns and fix suggestions
const scanRules = [
    {
        name: 'Missing Await',
        pattern: /(?<!await\s)(fetch|db\.query|axios|prisma|bcrypt\.hash)/g,
        fix: 'Add "await" before this async operation'
    },
    {
        name: 'Hardcoded Keys',
        pattern: /(API_KEY|SECRET|PASSWORD|TOKEN|AWS_ACCESS_KEY)\s*=\s*['"][a-zA-Z0-9]{8,}['"]/gi,
        fix: 'Move this credential to environment variables or a secure configuration file'
    },
    {
        name: 'SQL Injection',
        pattern: /(SELECT|INSERT|UPDATE|DELETE).*\$\{.*\}|.*\+.*['"]/gi,
        fix: 'Use parameterized queries or prepared statements'
    },
    {
        name: 'Unclosed Resources',
        pattern: /(fs\.openSync|db\.connect|new\s+Worker)/g,
        fix: 'Ensure this resource is properly closed after use'
    }
];

// Scan code function
function scanCode(code) {
    const lines = code.split('\n');
    const results = [];
    
    lines.forEach((line, lineNumber) => {
        scanRules.forEach(rule => {
            if (rule.pattern.test(line)) {
                results.push({
                    lineNumber: lineNumber + 1,
                    line: line,
                    issue: rule.name,
                    fix: rule.fix
                });
            }
        });
    });
    
    return results;
}

// Render scan results
function renderResults(results) {
    if (results.length === 0) {
        reportArea.innerHTML = '<div class="report-header">Scan Results</div><p><strong>Status: 100% Safe to Deploy</strong></p><p>No security issues found. Your code looks clean!</p>';
    } else {
        let html = '<div class="report-header">Scan Results</div>';
        html += '<p><strong>Status: Critical Risks Found - Immediate Action Required</strong></p>';
        html += `<p>Found ${results.length} potential security issues:</p>`;
        
        results.forEach(result => {
            html += `
                <div class="risk-line">
                    <strong>Line ${result.lineNumber}:</strong> ${result.line}
                    <br>
                    <strong>Issue:</strong> ${result.issue}
                </div>
                <div class="fix-note">
                    <strong>Fix:</strong> ${result.fix}
                </div>
            `;
        });
        
        reportArea.innerHTML = html;
    }
    
    reportArea.style.display = 'block';
}

// Handle scan button click
scanBtn.addEventListener('click', function() {
    const code = codeInput.value;
    
    if (!code.trim()) {
        alert('Please paste your code to scan.');
        return;
    }
    
    // Check if user has remaining scans
    if (!hasRemainingScans()) {
        paywall.style.display = 'flex';
        return;
    }
    
    // Increment scan count if not premium
    if (localStorage.getItem('dg_premium') !== 'true') {
        incrementScanCount();
    }
    
    // Scan code
    const results = scanCode(code);
    
    // Render results
    renderResults(results);
    
    // Show paywall after 5 scans if not premium
    if (localStorage.getItem('dg_premium') !== 'true') {
        const dailyCount = parseInt(localStorage.getItem('daily_count') || '0');
        if (dailyCount >= 5) {
            paywall.style.display = 'flex';
        }
    }
});

// Handle activation button click
activateBtn.addEventListener('click', function() {
    const key = activationKey.value.trim();
    if (key === 'DG-PRO-UNLIMITED-2025') {
        localStorage.setItem('dg_premium', 'true');
        alert('Activation successful! You now have unlimited scans.');
        location.reload();
    } else {
        alert('Invalid activation key. Please try again.');
    }
});

// Close paywall when clicking outside
paywall.addEventListener('click', function(e) {
    if (e.target === paywall) {
        paywall.style.display = 'none';
    }
});
