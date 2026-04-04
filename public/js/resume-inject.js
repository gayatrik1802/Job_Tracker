// Resume Button Injection Script
// This script automatically adds a resume button to the dashboard

(function() {
    'use strict';
    
    // Wait for DOM to be ready
    function addResumeButton() {
        // Find the navigation area
        const nav = document.querySelector('.nav');
        if (!nav) {
            console.log('Navigation not found, retrying...');
            setTimeout(addResumeButton, 500);
            return;
        }
        
        // Check if resume button already exists
        if (document.getElementById('resume-btn')) {
            return;
        }
        
        // Create resume button
        const resumeBtn = document.createElement('a');
        resumeBtn.id = 'resume-btn';
        resumeBtn.href = '/resume-upload.html';
        resumeBtn.style.cssText = `
            background: linear-gradient(135deg, #9f7aea 0%, #805ad5 100%);
            color: white;
            border: none;
            padding: 10px 20px;
            border-radius: 8px;
            margin-right: 10px;
            cursor: pointer;
            font-weight: 500;
            text-decoration: none;
            display: inline-flex;
            align-items: center;
            gap: 8px;
            font-size: 14px;
            transition: all 0.3s ease;
            box-shadow: 0 2px 8px rgba(159, 122, 234, 0.3);
        `;
        
        resumeBtn.innerHTML = '<i class="fas fa-file-upload"></i> My Resume';
        
        // Add hover effect
        resumeBtn.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-2px)';
            this.style.boxShadow = '0 4px 12px rgba(159, 122, 234, 0.4)';
        });
        
        resumeBtn.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(0)';
            this.style.boxShadow = '0 2px 8px rgba(159, 122, 234, 0.3)';
        });
        
        // Insert before the logout link
        const logoutBtn = nav.querySelector('#logout-btn') || nav.querySelector('a[href="/api/logout"]');
        if (logoutBtn) {
            nav.insertBefore(resumeBtn, logoutBtn);
        } else {
            nav.appendChild(resumeBtn);
        }
        
        console.log('✅ Resume button added successfully!');
    }
    
    // Start trying to add the button
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', addResumeButton);
    } else {
        addResumeButton();
    }
    
    // Also try after a short delay to ensure everything is loaded
    setTimeout(addResumeButton, 1000);
    
})();