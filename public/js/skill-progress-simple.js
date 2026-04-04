// Simple Skill Progress for Job Cards
(function () {
    'use strict';

    let userSkills = [];

    // Load user skills
    async function loadUserSkills() {
        try {
            const response = await fetch('/api/skills');
            if (response.ok) {
                userSkills = await response.json();
                console.log('✅ User skills loaded:', userSkills);
                addSkillProgressToAllCards();
            }
        } catch (error) {
            console.error('Error loading user skills:', error);
        }
    }

    // Calculate skill match percentage with enhanced accuracy
    function calculateSkillMatch(jobRequiredSkills) {
        console.log('🔍 Calculating skill match...');
        console.log('Raw job required skills:', jobRequiredSkills);
        console.log('User skills:', userSkills.map(s => s.skill_name));

        if (!jobRequiredSkills || jobRequiredSkills.length === 0) {
            console.log('❌ No job skills provided');
            return { percentage: 0, matchedSkills: [], missingSkills: [] };
        }

        if (!userSkills || userSkills.length === 0) {
            console.log('❌ No user skills found');
            return {
                percentage: 0,
                matchedSkills: [],
                missingSkills: jobRequiredSkills
            };
        }

        // Enhanced skill cleaning and normalization
        const cleanSkill = (skill) => {
            return skill
                .toLowerCase()
                .trim()
                .replace(/[^\w\s+#.-]/g, '') // Remove special chars except common ones in tech
                .replace(/\s+/g, ' ') // Normalize whitespace
                .trim();
        };

        const userSkillNames = userSkills
            .map(skill => cleanSkill(skill.skill_name))
            .filter(skill => skill.length > 0);

        const requiredSkillNames = jobRequiredSkills
            .map(skill => cleanSkill(skill))
            .filter(skill => skill.length > 0 && skill.length < 100); // Remove very long text

        console.log('Cleaned user skills:', userSkillNames);
        console.log('Cleaned required skills:', requiredSkillNames);

        // Remove duplicates from required skills
        const uniqueRequiredSkills = [...new Set(requiredSkillNames)];
        console.log('Unique required skills:', uniqueRequiredSkills);

        // Enhanced matching with better algorithm
        const matchedSkills = [];
        const missingSkills = [];

        uniqueRequiredSkills.forEach(requiredSkill => {
            let isMatched = false;
            let matchReason = '';

            // 1. Exact match
            if (userSkillNames.includes(requiredSkill)) {
                matchedSkills.push(requiredSkill);
                isMatched = true;
                matchReason = 'exact';
            } 
            // 2. Partial matches (both directions)
            else {
                for (const userSkill of userSkillNames) {
                    // Skip very short skills to avoid false matches
                    if (requiredSkill.length < 2 || userSkill.length < 2) continue;
                    
                    // Check if one skill contains the other (minimum 3 chars)
                    if (requiredSkill.length >= 3 && userSkill.includes(requiredSkill)) {
                        matchedSkills.push(requiredSkill);
                        isMatched = true;
                        matchReason = 'user contains required';
                        break;
                    }
                    if (userSkill.length >= 3 && requiredSkill.includes(userSkill)) {
                        matchedSkills.push(requiredSkill);
                        isMatched = true;
                        matchReason = 'required contains user';
                        break;
                    }
                }
            }

            // 3. Common variations and synonyms
            if (!isMatched) {
                const variations = {
                    'js': ['javascript', 'ecmascript'],
                    'javascript': ['js', 'ecmascript'],
                    'react': ['reactjs', 'react.js'],
                    'reactjs': ['react', 'react.js'],
                    'react.js': ['react', 'reactjs'],
                    'node': ['nodejs', 'node.js'],
                    'nodejs': ['node', 'node.js'],
                    'node.js': ['node', 'nodejs'],
                    'css': ['css3', 'cascading style sheets'],
                    'css3': ['css'],
                    'html': ['html5', 'hypertext markup language'],
                    'html5': ['html'],
                    'python': ['py'],
                    'py': ['python'],
                    'typescript': ['ts'],
                    'ts': ['typescript'],
                    'c++': ['cpp', 'cplusplus'],
                    'cpp': ['c++'],
                    'c#': ['csharp'],
                    'csharp': ['c#'],
                    'sql': ['mysql', 'postgresql', 'sqlite'],
                    'mysql': ['sql'],
                    'postgresql': ['sql', 'postgres'],
                    'postgres': ['postgresql', 'sql']
                };

                const requiredVariations = variations[requiredSkill] || [];
                for (const userSkill of userSkillNames) {
                    if (requiredVariations.includes(userSkill)) {
                        matchedSkills.push(requiredSkill);
                        isMatched = true;
                        matchReason = 'variation match';
                        break;
                    }
                    
                    // Check reverse variations
                    const userVariations = variations[userSkill] || [];
                    if (userVariations.includes(requiredSkill)) {
                        matchedSkills.push(requiredSkill);
                        isMatched = true;
                        matchReason = 'reverse variation';
                        break;
                    }
                }
            }

            if (!isMatched) {
                missingSkills.push(requiredSkill);
            } else {
                console.log(`  ✅ Matched "${requiredSkill}" (${matchReason})`);
            }
        });

        const percentage = uniqueRequiredSkills.length > 0
            ? Math.round((matchedSkills.length / uniqueRequiredSkills.length) * 100)
            : 0;

        console.log('📊 Final Match Results:');
        console.log(`  Total required: ${uniqueRequiredSkills.length}`);
        console.log(`  Matched: ${matchedSkills.length}`);
        console.log(`  Missing: ${missingSkills.length}`);
        console.log(`  Percentage: ${percentage}%`);
        console.log('  Matched skills:', matchedSkills);
        console.log('  Missing skills:', missingSkills);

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
            <div class="skill-progress-container" style="position: relative; width: ${size}px; height: ${size}px; display: inline-block;">
                <svg width="${size}" height="${size}" style="transform: rotate(-90deg);">
                    <circle
                        cx="${size / 2}"
                        cy="${size / 2}"
                        r="${radius}"
                        stroke="#e5e7eb"
                        stroke-width="4"
                        fill="none"
                    />
                    <circle
                        cx="${size / 2}"
                        cy="${size / 2}"
                        r="${radius}"
                        stroke="${color}"
                        stroke-width="4"
                        fill="none"
                        stroke-dasharray="${circumference}"
                        stroke-dashoffset="${strokeDashoffset}"
                        stroke-linecap="round"
                        style="transition: stroke-dashoffset 0.8s ease-in-out;"
                    />
                </svg>
                <div style="
                    position: absolute;
                    top: 50%;
                    left: 50%;
                    transform: translate(-50%, -50%);
                    font-size: 12px;
                    font-weight: 600;
                    color: ${color};
                    text-align: center;
                    line-height: 1;
                ">
                    ${percentage}%
                </div>
            </div>
        `;
    }

    // Add skill progress to all existing job cards
    function addSkillProgressToAllCards() {
        const jobCards = document.querySelectorAll('.job-card');
        console.log(`Found ${jobCards.length} job cards`);

        jobCards.forEach((card, index) => {
            // Skip if already has progress indicator
            if (card.querySelector('.skill-progress-container')) {
                return;
            }

            // Enhanced skill extraction from job cards
            let requiredSkills = [];
            console.log(`\n🔍 Extracting skills from card ${index + 1}:`);

            // Method 1: Look for skill capsules/tags
            const skillsElement = card.querySelector('.job-card-skills-display');
            if (skillsElement) {
                const skillCapsules = skillsElement.querySelectorAll('.skill-capsule, span, .tag, .badge');
                const extractedSkills = Array.from(skillCapsules)
                    .map(capsule => capsule.textContent.trim())
                    .filter(skill => skill.length > 0 && skill.length < 50);
                
                if (extractedSkills.length > 0) {
                    requiredSkills = extractedSkills;
                    console.log('  Method 1 (capsules):', requiredSkills);
                }
            }

            // Method 2: Look in detail items for "Required Skills:"
            if (requiredSkills.length === 0) {
                const detailItems = card.querySelectorAll('.detail-item');
                detailItems.forEach(item => {
                    const text = item.textContent;
                    if (text.includes('Required Skills:') || text.includes('Skills:')) {
                        let skillsText = text
                            .replace('Required Skills:', '')
                            .replace('Skills:', '')
                            .trim();
                        
                        if (skillsText && skillsText !== 'No skills specified' && skillsText !== '') {
                            // Handle different separators and formats
                            const separators = [',', ';', '|', '•', '/', '\\n', '\\r'];
                            let skills = [skillsText];

                            // Try each separator
                            for (const sep of separators) {
                                if (skillsText.includes(sep)) {
                                    skills = skillsText.split(sep);
                                    break;
                                }
                            }

                            // Clean and filter skills
                            const cleanedSkills = skills
                                .map(s => s.trim())
                                .filter(s => {
                                    return s.length > 0 && 
                                           s.length < 50 && 
                                           s !== 'No skills specified' &&
                                           !s.includes('Required Skills') &&
                                           !s.includes('Skills:');
                                });

                            if (cleanedSkills.length > 0) {
                                requiredSkills = cleanedSkills;
                                console.log('  Method 2 (detail items):', requiredSkills);
                            }
                        }
                    }
                });
            }

            // Method 3: Look for any skill-related elements
            if (requiredSkills.length === 0) {
                const skillSelectors = [
                    '[class*="skill"]',
                    '[class*="tag"]',
                    '[class*="badge"]',
                    '[class*="chip"]',
                    '.technology',
                    '.requirement'
                ];
                
                for (const selector of skillSelectors) {
                    const skillElements = card.querySelectorAll(selector);
                    if (skillElements.length > 0) {
                        const extractedSkills = Array.from(skillElements)
                            .map(el => el.textContent.trim())
                            .filter(skill => {
                                return skill.length > 0 && 
                                       skill.length < 50 && 
                                       !skill.includes('Required') &&
                                       !skill.includes('Skills');
                            });
                        
                        if (extractedSkills.length > 0) {
                            requiredSkills = extractedSkills;
                            console.log(`  Method 3 (${selector}):`, requiredSkills);
                            break;
                        }
                    }
                }
            }

            // Method 4: Fallback - look for common tech terms in any text
            if (requiredSkills.length === 0) {
                const cardText = card.textContent.toLowerCase();
                const commonSkills = [
                    'javascript', 'python', 'java', 'react', 'node', 'sql', 'html', 'css',
                    'angular', 'vue', 'php', 'c++', 'c#', 'typescript', 'mongodb', 'mysql',
                    'aws', 'docker', 'kubernetes', 'git', 'linux', 'windows', 'azure'
                ];
                
                const foundSkills = commonSkills.filter(skill => cardText.includes(skill));
                if (foundSkills.length > 0) {
                    requiredSkills = foundSkills;
                    console.log('  Method 4 (text search):', requiredSkills);
                }
            }

            // Remove duplicates and clean final list
            requiredSkills = [...new Set(requiredSkills)]
                .map(skill => skill.trim())
                .filter(skill => skill.length > 0);

            console.log(`Card ${index + 1} skills:`, requiredSkills);

            if (requiredSkills.length > 0) {
                const skillMatch = calculateSkillMatch(requiredSkills);
                const progressHtml = createCircularProgress(skillMatch.percentage, 50);

                // Find the job header to add progress
                const jobHeader = card.querySelector('.job-header');
                if (jobHeader) {
                    // Create progress wrapper
                    const progressWrapper = document.createElement('div');
                    progressWrapper.style.cssText = `
                        display: flex;
                        flex-direction: column;
                        align-items: center;
                        margin-left: auto;
                        margin-right: 10px;
                    `;

                    progressWrapper.innerHTML = `
                        ${progressHtml}
                        <div style="font-size: 12px; font-weight: bold; color: #4b5563; margin-top: 2px; text-align: center;">Eligible</div>
                    `;

                    // Add detailed tooltip on hover
                    const tooltipText = [
                        `Eligibility: ${skillMatch.percentage}%`,
                        `Required: ${requiredSkills.length} skills`,
                        `You have: ${skillMatch.matchedSkills.length} skills`,
                        '',
                        '✅ Matched Skills:',
                        skillMatch.matchedSkills.length > 0 ? skillMatch.matchedSkills.join(', ') : 'None',
                        '',
                        '❌ Missing Skills:',
                        skillMatch.missingSkills.length > 0 ? skillMatch.missingSkills.join(', ') : 'None'
                    ].join('\n');

                    progressWrapper.title = tooltipText;

                    // Insert before delete button
                    const deleteBtn = jobHeader.querySelector('.delete-btn');
                    if (deleteBtn) {
                        jobHeader.insertBefore(progressWrapper, deleteBtn);
                    } else {
                        jobHeader.appendChild(progressWrapper);
                    }

                    console.log(`✅ Added progress to card ${index + 1}: ${skillMatch.percentage}%`);
                }
            }
        });
    }

    // Initialize when DOM is ready
    function init() {
        console.log('🚀 Initializing skill progress...');
        loadUserSkills();

        // Also watch for new cards being added
        const observer = new MutationObserver(function (mutations) {
            mutations.forEach(function (mutation) {
                if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
                    // Check if new job cards were added
                    const hasNewCards = Array.from(mutation.addedNodes).some(node =>
                        node.nodeType === 1 && (
                            node.classList?.contains('job-card') ||
                            node.querySelector?.('.job-card')
                        )
                    );

                    if (hasNewCards) {
                        console.log('New job cards detected, adding skill progress...');
                        setTimeout(addSkillProgressToAllCards, 500);
                    }
                }
            });
        });

        // Start observing
        if (document.body) {
            observer.observe(document.body, { childList: true, subtree: true });
        }
    }

    // Start when page loads
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    // Also try after delays to catch dynamically loaded content
    setTimeout(init, 1000);
    setTimeout(init, 3000);

})();