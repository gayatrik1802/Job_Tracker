// Dark Mode Auto-Apply Functionality
// This file automatically applies saved dark mode preference to pages without toggle buttons

// Load saved dark mode preference automatically
function initializeDarkMode() {
    const savedDarkMode = localStorage.getItem('darkMode');
    const checkbox = document.querySelector('.theme-switch__checkbox');
    
    if (savedDarkMode === 'true') {
        document.body.classList.add('dark-mode');
        if (checkbox) checkbox.checked = true;
    }
}

// Initialize dark mode when DOM is loaded
document.addEventListener('DOMContentLoaded', initializeDarkMode);