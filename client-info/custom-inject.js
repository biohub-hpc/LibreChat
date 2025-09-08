console.log("Custom inject script loaded at", new Date().toISOString());

// Track if we're actively adding links to prevent conflicts
let isAddingLinks = false;

function addLoginLink() {
    const forms = document.querySelectorAll('form');
    const loginContainers = document.querySelectorAll('[class*="login"], [class*="Login"], [class*="auth"], [class*="Auth"]');
    
    forms.forEach(form => {
        if (!form.querySelector('.custom-info-link-login') && !document.querySelector('.custom-info-link-login')) {
            const linkDiv = document.createElement('div');
            linkDiv.className = 'custom-info-link-login';
            linkDiv.style.cssText = 'text-align: center; margin-top: 1rem; padding: 1rem;';
            linkDiv.innerHTML = '<a href="/info" target="_blank" style="color: #3b82f6; text-decoration: underline; font-size: 18px; font-weight: 500;">AI Resources Hub</a>';
            
            if (form.parentElement) {
                form.parentElement.appendChild(linkDiv);
            } else {
                form.appendChild(linkDiv);
            }
            console.log("Added login link to form");
        }
    });
    
    loginContainers.forEach(container => {
        if (!container.querySelector('.custom-info-link-login') && !document.querySelector('.custom-info-link-login')) {
            const linkDiv = document.createElement('div');
            linkDiv.className = 'custom-info-link-login';
            linkDiv.style.cssText = 'text-align: center; margin-top: 1rem; padding: 1rem;';
            linkDiv.innerHTML = '<a href="/info" target="_blank" style="color: #3b82f6; text-decoration: underline; font-size: 18px; font-weight: 500;">AI Resources Hub</a>';
            container.appendChild(linkDiv);
            console.log("Added login link to container");
        }
    });
}

function addSidebarLink() {
    // First, remove ALL existing nav links to prevent duplicates
    document.querySelectorAll('.custom-info-link-nav').forEach(el => el.remove());
    
    // Only look for nav elements that are actually sidebars (on the left, narrow)
    const allNavs = document.querySelectorAll('nav');
    let leftSidebar = null;
    
    allNavs.forEach(nav => {
        const rect = nav.getBoundingClientRect();
        // Must be on the left side of screen AND be narrow (sidebar-like)
        if (rect.left < 100 && rect.width < 400 && rect.width > 50) {
            // Additional check: should contain user info or navigation items
            const hasUserInfo = nav.textContent.includes('@') || 
                              nav.querySelector('[class*="user"]') ||
                              nav.querySelector('[class*="User"]');
            const hasNavItems = nav.querySelectorAll('a, button').length > 1;
            
            if (hasUserInfo || hasNavItems) {
                leftSidebar = nav;
            }
        }
    });
    
    // Only add to the left sidebar, nowhere else
    if (leftSidebar) {
        const linkButton = document.createElement('a');
        linkButton.href = '/info';
        linkButton.target = '_blank';
        linkButton.className = 'custom-info-link-nav';
        linkButton.style.cssText = `
            display: flex;
            align-items: center;
            gap: 12px;
            padding: 12px 16px;
            color: #3b82f6;
            text-decoration: none;
            transition: background-color 0.2s;
            cursor: pointer;
            font-size: 16px;
            font-weight: 500;
        `;
        linkButton.innerHTML = `
            <div style="width: 24px; height: 24px; border-radius: 50%; background-color: #3b82f6; color: white; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 14px; font-style: italic; font-family: serif;">
                i
            </div>
            <span>AI Resources Hub</span>
        `;
        linkButton.onmouseover = function() { 
            this.style.backgroundColor = 'rgba(59, 130, 246, 0.1)'; 
        };
        linkButton.onmouseout = function() { 
            this.style.backgroundColor = 'transparent'; 
        };
        
        leftSidebar.appendChild(linkButton);
        console.log("Added sidebar link to left nav only");
    }
}

function addAllLinks() {
    if (isAddingLinks) return;
    isAddingLinks = true;
    
    try {
        // Check if we're on login page
        const isLoginPage = document.querySelector('form[action*="login"]') || 
                          document.querySelector('[class*="Login"]') ||
                          window.location.pathname.includes('login');
        
        if (isLoginPage) {
            addLoginLink();
        } else {
            // Main app - only add sidebar link
            addSidebarLink();
        }
    } finally {
        isAddingLinks = false;
    }
}

// AGGRESSIVE APPROACH: Run very frequently initially, then settle into regular checking
function aggressiveSetup() {
    // Run immediately
    addAllLinks();
    
    // Run very frequently for the first 20 seconds after page load
    let rapidCount = 0;
    const rapidInterval = setInterval(() => {
        addAllLinks();
        rapidCount++;
        if (rapidCount > 40) { // 40 times * 500ms = 20 seconds
            clearInterval(rapidInterval);
        }
    }, 500);
    
    // Also run at specific intervals
    [100, 200, 300, 500, 750, 1000, 1500, 2000, 3000, 5000, 7500, 10000, 15000, 20000].forEach(delay => {
        setTimeout(addAllLinks, delay);
    });
}

// Initial aggressive setup
aggressiveSetup();

// Set up permanent monitoring - check every 2 seconds forever
setInterval(() => {
    // Always remove duplicates
    const navLinks = document.querySelectorAll('.custom-info-link-nav');
    if (navLinks.length > 1) {
        console.log(`Found ${navLinks.length} nav links, removing duplicates...`);
        for (let i = 1; i < navLinks.length; i++) {
            navLinks[i].remove();
        }
    }
    
    // Re-add if missing
    const hasLoginLink = document.querySelector('.custom-info-link-login');
    const hasNavLink = document.querySelector('.custom-info-link-nav');
    const isLoginPage = document.querySelector('[class*="Login"]');
    
    if (isLoginPage && !hasLoginLink) {
        console.log("Login link missing, re-adding...");
        addLoginLink();
    } else if (!isLoginPage && !hasNavLink) {
        console.log("Nav link missing, re-adding...");
        addSidebarLink();
    }
}, 2000);

console.log("Custom inject script setup complete - aggressive monitoring enabled");
