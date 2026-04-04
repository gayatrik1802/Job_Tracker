// Skill Progress Functionality for Job Cards

// Global variables for skill progress
let userSkills = [];

// Load user skills
async function loadUserSkills() {
    try {
        const response = await fetch('/api/skills');
        if (response.ok) {
            userSkills = await response.json();
            console.log('User skills loaded:', userSkills);
        } else {
            console.error('Failed to fetch user skills');
        }
    } catch (error) {
        console.error('Error loading user skills:', error);
    }
}

// Calculate skill match percentage
function calculateSkillMatch(jobRequiredSkills) {
    if (!jobRequiredSkills || jobRequiredSkills.length === 0) {
        return { percentage: 0, matchedSkills: [], missingSkills: [] };
    }

    const userSkillNames = userSkills.map(skill => skill.skill_name.toLowerCase());
    const requiredSkillNames = jobRequiredSkills.map(skill => skill.toLowerCase());
    
    const matchedSkills = requiredSkillNames.filter(skill => 
        userSkillNames.some(userSkill => userSkill.includes(skill) || skill.includes(userSkill))
    );
    
    const missingSkills = requiredSkillNames.filter(skill => 
        !userSkillNames.some(userSkill => userSkill.includes(skill) || skill.includes(userSkill))
    );
    
    const percentage = requiredSkillNames.length > 0 
        ? Math.round((matchedSkills.length / requiredSkillNames.length) * 100) 
        : 0;
    
    return { percentage, matchedSkills, missingSkills };
}

// Create circular progress indicator
function createCircularProgress(percentage, size = 60) {
    const radius = (size - 8) / 2;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (percentage / 100) * circumference;
    
    // Determine color based on percentage
    let color = '#ef4444'; // Red for low match
    if (percentage >= 70) color = '#22c55e'; // Green for high match
    else if (percentage >= 40) color = '#f59e0b'; // Yellow for medium match
    
    return `
        <div class="skill-progress-container" style="position: relative; width: ${size}px; height: ${size}px;">
            <svg width="${size}" height="${size}" class="skill-progress-circle">
                <circle
                    cx="${size/2}"
                    cy="${size/2}"
                    r="${radius}"
                    stroke="#e5e7eb"
                    stroke-width="4"
                    fill="none"
                />
                <circle
                    cx="${size/2}"
                    cy="${size/2}"
                    r="${radius}"
                    stroke="${color}"
                    stroke-width="4"
                    fill="none"
                    stroke-dasharray="${circumference}"
                    stroke-dashoffset="${strokeDashoffset}"
                    stroke-linecap="round"
                    transform="rotate(-90 ${size/2} ${size/2})"
                    class="progress-circle"
                />
            </svg>
            <div class="skill-progress-text" style="
                position: absolute;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                font-size: ${size > 50 ? '12px' : '10px'};
                font-weight: 600;
                color: ${color};
            ">
                ${percentage}%
            </div>
        </div>
    `;
}

// Create skill match details tooltip
function createSkillMatchTooltip(matchData) {
    const { percentage, matchedSkills, missingSkills } = matchData;
    
    let tooltipContent = `<div class="skill-match-tooltip">`;
    tooltipContent += `<div class="tooltip-header">Skill Match: ${percentage}%</div>`;
    
    if (matchedSkills.length > 0) {
        tooltipContent += `<div class="matched-skills">
            <strong>✓ You have:</strong><br>
            ${matchedSkills.map(skill => `<span class="skill-tag matched">${skill}</span>`).join(' ')}
        </div>`;
    }
    
    if (missingSkills.length > 0) {
        tooltipContent += `<div class="missing-skills">
            <strong>✗ You need:</strong><br>
            ${missingSkills.map(skill => `<span class="skill-tag missing">${skill}</span>`).join(' ')}
        </div>`;
    }
    
    tooltipContent += `</div>`;
    return tooltipContent;
}

// Add skill progress to job card
function addSkillProgressToCard(card, jobRequiredSkills) {
    const skillMatchData = calculateSkillMatch(jobRequiredSkills);
    const progressHtml = createCircularProgress(skillMatchData.percentage);
    const tooltipHtml = createSkillMatchTooltip(skillMatchData);
    
    // Find the job header and add progress indicator
    const jobHeader = card.querySelector('.job-header');
    if (jobHeader) {
        const progressContainer = document.createElement('div');
        progressContainer.className = 'skill-progress-wrapper';
        progressContainer.innerHTML = `
            <div class="skill-progress-indicator" data-tooltip="${encodeURIComponent(tooltipHtml)}">
                ${progressHtml}
                <div class="progress-label">Skills</div>
            </div>
        `;
        
        // Insert after status dropdown container
        const statusContainer = jobHeader.querySelector('.status-dropdown-container');
        if (statusContainer) {
            statusContainer.insertAdjacentElement('afterend', progressContainer);
        } else {
            jobHeader.appendChild(progressContainer);
        }
    }
}

// Initialize tooltips for skill progress
function initializeSkillProgressTooltips() {
    const progressIndicators = document.querySelectorAll('.skill-progress-indicator[data-tooltip]');
    
    progressIndicators.forEach(indicator => {
        let tooltip = null;
        
        indicator.addEventListener('mouseenter', function(e) {
            const tooltipData = decodeURIComponent(this.getAttribute('data-tooltip'));
            
            tooltip = document.createElement('div');
            tooltip.className = 'skill-progress-tooltip';
            tooltip.innerHTML = tooltipData;
            tooltip.style.cssText = `
                position: absolute;
                z-index: 1000;
                background: rgba(0, 0, 0, 0.9);
                color: white;
                padding: 1rem;
                border-radius: 8px;
                font-size: 0.875rem;
                max-width: 300px;
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
                pointer-events: none;
                opacity: 0;
                transition: opacity 0.3s ease;
            `;
            
            document.body.appendChild(tooltip);
            
            // Position tooltip
            const rect = this.getBoundingClientRect();
            const tooltipRect = tooltip.getBoundingClientRect();
            
            let left = rect.left + (rect.width / 2) - (tooltipRect.width / 2);
            let top = rect.top - tooltipRect.height - 10;
            
            // Adjust if tooltip goes off screen
            if (left < 10) left = 10;
            if (left + tooltipRect.width > window.innerWidth - 10) {
                left = window.innerWidth - tooltipRect.width - 10;
            }
            if (top < 10) {
                top = rect.bottom + 10;
            }
            
            tooltip.style.left = left + 'px';
            tooltip.style.top = top + 'px';
            
            // Fade in
            setTimeout(() => {
                if (tooltip) tooltip.style.opacity = '1';
            }, 10);
        });
        
        indicator.addEventListener('mouseleave', function() {
            if (tooltip) {
                tooltip.style.opacity = '0';
                setTimeout(() => {
                    if (tooltip && tooltip.parentNode) {
                        tooltip.parentNode.removeChild(tooltip);
                    }
                }, 300);
                tooltip = null;
            }
        });
    });
}

// Export functions for global use
window.skillProgress = {
    loadUserSkills,
    calculateSkillMatch,
    createCircularProgress,
    createSkillMatchTooltip,
    addSkillProgressToCard,
    initializeSkillProgressTooltips
};
    document.addEventListener('mouseover', function(e) {
        if (e.target.closest('.skill-progress-indicator')) {
            const indicator = e.target.closest('.skill-progress-indicator');
            const tooltipData = indicator.getAttribute('data-tooltip');
            if (tooltipData) {
                showTooltip(e, decodeURIComponent(tooltipData));
            }
        }
    });
    
    document.addEventListener('mouseout', function(e) {
        if (e.target.closest('.skill-progress-indicator')) {
            hideTooltip();
        }
    });
}

// Tooltip functions
let currentTooltip = null;

function showTooltip(event, content) {
    hideTooltip(); // Remove any existing tooltip
    
    const tooltip = document.createElement('div');
    tooltip.className = 'skill-progress-tooltip';
    tooltip.innerHTML = content;
    tooltip.style.cssText = `
        position: absolute;
        background: rgba(0, 0, 0, 0.9);
        color: white;
        padding: 12px;
        border-radius: 8px;
        font-size: 12px;
        max-width: 250px;
        z-index: 1000;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
        pointer-events: none;
    `;
    
    document.body.appendChild(tooltip);
    
    // Position tooltip
    const rect = tooltip.getBoundingClientRect();
    const x = event.pageX - rect.width / 2;
    const y = event.pageY - rect.height - 10;
    
    tooltip.style.left = Math.max(10, Math.min(x, window.innerWidth - rect.width - 10)) + 'px';
    tooltip.style.top = Math.max(10, y) + 'px';
    
    currentTooltip = tooltip;
}

function hideTooltip() {
    if (currentTooltip) {
        currentTooltip.remove();
        currentTooltip = null;
    }
}

// Export functions for use in dashboard
window.skillProgress = {
    loadUserSkills,
    calculateSkillMatch,
    createCircularProgress,
    addSkillProgressToCard,
    initializeSkillProgressTooltips
};
// RESU
ME BUTTON INJECTION - Automatically adds resume button to dashboard
(function() {
    'use strict';
    
    function addResumeButton() {
        // Find the navigation area
        const nav = document.querySelector('.nav');
        if (!nav) {
            setTimeout(addResumeButton, 500);
            return;
        }
        
        // Check if resume button already exists
        if (document.getElementById('resume-btn-injected')) {
            return;
        }
        
        // Create resume button
        const resumeBtn = document.createElement('a');
        resumeBtn.id = 'resume-btn-injected';
        resumeBtn.href = '/resume-upload.html';
        resumeBtn.style.cssText = `
            background: linear-gradient(135deg, #9f7aea 0%, #805ad5 100%) !important;
            color: white !important;
            border: none !important;
            padding: 10px 20px !important;
            border-radius: 8px !important;
            margin-right: 10px !important;
            cursor: pointer !important;
            font-weight: 500 !important;
            text-decoration: none !important;
            display: inline-flex !important;
            align-items: center !important;
            gap: 8px !important;
            font-size: 14px !important;
            transition: all 0.3s ease !important;
            box-shadow: 0 2px 8px rgba(159, 122, 234, 0.3) !important;
            z-index: 9999 !important;
            position: relative !important;
        `;
        
        resumeBtn.innerHTML = '<i class="fas fa-file-upload"></i> My Resume';
        
        // Add hover effects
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
        
        console.log('✅ RESUME BUTTON ADDED SUCCESSFULLY!');
        
        // Make it flash briefly to draw attention
        resumeBtn.style.animation = 'flash 2s ease-in-out';
        const style = document.createElement('style');
        style.textContent = `
            @keyframes flash {
                0%, 100% { opacity: 1; }
                50% { opacity: 0.7; transform: scale(1.05); }
            }
        `;
        document.head.appendChild(style);
    }
    
    // Multiple attempts to ensure the button gets added
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', addResumeButton);
    } else {
        addResumeButton();
    }
    
    // Try multiple times with different delays
    setTimeout(addResumeButton, 500);
    setTimeout(addResumeButton, 1000);
    setTimeout(addResumeButton, 2000);
    
    // Also watch for navigation changes
    const observer = new MutationObserver(function(mutations) {
        mutations.forEach(function(mutation) {
            if (mutation.type === 'childList') {
                addResumeButton();
            }
        });
    });
    
    // Start observing
    if (document.body) {
        observer.observe(document.body, { childList: true, subtree: true });
    } else {
        document.addEventListener('DOMContentLoaded', function() {
            observer.observe(document.body, { childList: true, subtree: true });
        });
    }
    
})();