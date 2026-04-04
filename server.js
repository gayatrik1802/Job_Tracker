const express = require('express');
const session = require('express-session');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const axios = require('axios');
const path = require('path');
const bodyParser = require('body-parser');
const multer = require('multer');
const fs = require('fs');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());

// Custom middleware to inject resume button into dashboard
app.get('/dashboard.html', (req, res) => {
    const fs = require('fs');
    const path = require('path');

    try {
        let dashboardContent = fs.readFileSync(path.join(__dirname, 'public', 'dashboard.html'), 'utf8');

        // Inject resume button into dashboard buttons area
        const resumeButton = `
                        <a href="/resume-upload.html" class="resume-upload-btn" style="background: linear-gradient(135deg, #9f7aea 0%, #805ad5 100%); color: white; border: none; padding: 0.75rem 1.5rem; border-radius: 8px; font-weight: 500; cursor: pointer; transition: all 0.3s ease; display: flex; align-items: center; gap: 0.5rem; font-size: 0.875rem; text-decoration: none;">
                            <i class="fas fa-file-upload"></i>
                            My Resume
                        </a>`;

        // Find the dashboard-buttons div and insert resume button after the first button
        dashboardContent = dashboardContent.replace(
            /(<button class="add-new-btn"[^>]*>[\s\S]*?<\/button>)/,
            '$1\n' + resumeButton
        );

        // Inject skill progress script if not already present
        if (!dashboardContent.includes('skill-progress-simple.js')) {
            dashboardContent = dashboardContent.replace(
                '</body>',
                '    <script src="/js/skill-progress-simple.js"></script>\n</body>'
            );
        }


        res.send(dashboardContent);
    } catch (error) {
        console.error('Error serving dashboard:', error);
        res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
    }
});

app.use(express.static('public'));

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadsDir);
    },
    filename: function (req, file, cb) {
        const userId = req.session.userId;
        const fileExtension = path.extname(file.originalname);
        cb(null, `resume_${userId}_${Date.now()}${fileExtension}`);
    }
});

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB limit
    },
    fileFilter: function (req, file, cb) {
        const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Invalid file type. Only PDF, DOC, and DOCX files are allowed.'));
        }
    }
});

// Session configuration
app.use(session({
    secret: process.env.SESSION_SECRET || '734205f4a7ae1f8bd0b50c429441cbcb1e0f99b6a17fcd18b39c853bd0a0183ccd72d8ae47d45ab39db22a4a77ea0f3bbf2742ab691d401617f85d3340e623f0',
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 } // 24 hours
}));

// Database configuration
const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '12345',
    database: process.env.DB_NAME || 'job_tracker',
    port: process.env.DB_PORT || 3306
};

// Create database connection pool
let pool;

async function initializeDatabase() {
    try {
        pool = mysql.createPool(dbConfig);

        // Test connection
        const connection = await pool.getConnection();
        console.log('✅ Database connected successfully');
        connection.release();

        // Create tables if they don't exist
        await createTables();
    } catch (error) {
        console.error('❌ Database connection failed:');
        console.error('Error Code:', error.code);
        console.error('Error Message:', error.message);
        console.error('SQL State:', error.sqlState);
        console.error('\nFull Error:', error);
        console.error('\n💡 Please run: node test-db-connection.js');
        process.exit(1);
    }
}

async function createTables() {
    try {
        const createUsersTable = `
            CREATE TABLE IF NOT EXISTS users (
                id INT AUTO_INCREMENT PRIMARY KEY,
                email VARCHAR(120) UNIQUE NOT NULL,
                password VARCHAR(200) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `;

        const createJobsTable = `
            CREATE TABLE IF NOT EXISTS jobs (
                id INT AUTO_INCREMENT PRIMARY KEY,
                title VARCHAR(120) NOT NULL,
                company VARCHAR(120) NOT NULL,
                link VARCHAR(500) NOT NULL,
                deadline DATETIME NULL, -- Changed to allow NULL
                status VARCHAR(20) NOT NULL,
                slot INT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                user_id INT NOT NULL,
                deadline_completed BOOLEAN DEFAULT FALSE, -- New column
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `;

        const createApplicationsTable = `
            CREATE TABLE IF NOT EXISTS applications (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                job_id INT NOT NULL,
                application_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                status VARCHAR(50) NOT NULL,
                notes TEXT,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE
            )
        `;

        const createUserSkillsTable = `
            CREATE TABLE IF NOT EXISTS user_skills (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                skill_name VARCHAR(100) NOT NULL,
                skill_level VARCHAR(50),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `;

        const createJobRequiredSkillsTable = `
            CREATE TABLE IF NOT EXISTS job_required_skills (
                id INT AUTO_INCREMENT PRIMARY KEY,
                job_id INT NOT NULL,
                skill_name VARCHAR(100) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE
            )
        `;

        const createEventsTable = `
            CREATE TABLE IF NOT EXISTS events (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                title VARCHAR(255) NOT NULL,
                date DATE NOT NULL,
                time TIME,
                description TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `;

        const createResumesTable = `
            CREATE TABLE IF NOT EXISTS resumes (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                filename VARCHAR(255) NOT NULL,
                original_filename VARCHAR(255) NOT NULL,
                file_path VARCHAR(500) NOT NULL,
                file_size INT NOT NULL,
                mime_type VARCHAR(100) NOT NULL,
                upload_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `;

        await pool.execute(createUsersTable);
        await pool.execute(createJobsTable);
        await pool.execute(createApplicationsTable);
        await pool.execute(createUserSkillsTable);
        await pool.execute(createJobRequiredSkillsTable);
        await pool.execute(createEventsTable);
        await pool.execute(createResumesTable);
        console.log('✅ Database tables created/verified');
    } catch (error) {
        console.error('❌ Error creating tables:', error);
    }
}

// Authentication middleware
function requireAuth(req, res, next) {
    if (!req.session.userId) {
        return res.status(401).json({ error: 'Unauthorized' });
    }
    next();
}

// Get authenticated user's data
app.get('/api/user', requireAuth, async (req, res) => {
    try {
        const userId = req.session.userId;
        const [users] = await pool.execute(
            'SELECT id, email FROM users WHERE id = ?',
            [userId]
        );
        if (users.length > 0) {
            res.json({ success: true, user: users[0] });
        } else {
            res.status(404).json({ error: 'User not found' });
        }
    } catch (error) {
        console.error('Error fetching user data:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// API Routes

// Check authentication status
app.get('/api/check-auth', (req, res) => {
    if (req.session.userId) {
        res.json({ authenticated: true });
    } else {
        res.status(401).json({ authenticated: false });
    }
});

// Get all jobs for the authenticated user
app.get('/api/jobs', requireAuth, async (req, res) => {
    try {
        const [jobs] = await pool.execute(
            'SELECT * FROM jobs WHERE user_id = ? ORDER BY slot',
            [req.session.userId]
        );
        res.json(jobs);
    } catch (error) {
        console.error('Error fetching jobs:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Add a new job
app.post('/api/add-job', requireAuth, async (req, res) => {
    try {
        const { link, slot, required_skills } = req.body; // Add required_skills
        const userId = req.session.userId;
        // Initialize skillsToSave from the request body so it's available across scopes
        let skillsToSave = (required_skills && Array.isArray(required_skills)) ? required_skills : [];

        // Check if the link is from naukri.com
        if (link.includes('naukri.com')) {
            console.log('Naukri.com link detected. Skipping parser and prompting for manual entry.');
            return res.json({ manual: true, link, slot, error: 'Naukri.com links require manual entry.', required_skills: skillsToSave });
        }

        // Call Python parser service
        const parserServiceUrl = process.env.PARSER_SERVICE_URL || 'http://localhost:5000';

        try {
            const parserResponse = await axios.post(`${parserServiceUrl}/parse-job`, {
                link: link
            }, {
                timeout: 10000 // 10 second timeout
            });

            const jobInfo = parserResponse.data;

            if (jobInfo.manual) {
                return res.json({ manual: true, link, slot });
            }

            // Determine the skills to save: prioritize parsed skills, then use manually entered skills
            skillsToSave = (jobInfo.required_skills && Array.isArray(jobInfo.required_skills))
                ? jobInfo.required_skills
                : skillsToSave;

            // Insert new job
            const [jobResult] = await pool.execute(
                'INSERT INTO jobs (slot, title, company, deadline, status, link, user_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
                [slot, jobInfo.title, jobInfo.company, jobInfo.deadline, jobInfo.status, link, userId]
            );

            // Save required skills
            const newJobId = jobResult.insertId;
            if (skillsToSave.length > 0) {
                for (const skill_name of skillsToSave) {
                    await pool.execute(
                        'INSERT INTO job_required_skills (job_id, skill_name) VALUES (?, ?)',
                        [newJobId, skill_name.trim()]
                    );
                }
            }

            // Automatically create an application entry for the new job
            await pool.execute(
                'INSERT INTO applications (user_id, job_id, status) VALUES (?, ?, ?)',
                [userId, newJobId, 'Applied']
            );

            // Fetch user skills to include in response
            const [userSkills] = await pool.execute(
                'SELECT skill_name FROM user_skills WHERE user_id = ?',
                [userId]
            );

            res.json({ success: true, userSkills: userSkills.map(s => s.skill_name) });
        } catch (parserError) {
            console.error('Parser service error:', parserError.message);

            // Create a basic job entry when parser service is not available
            console.log('Creating basic job entry without parser...');

            try {
                // Extract basic info from URL
                const url = new URL(link);
                const domain = url.hostname.replace('www.', '');
                const basicTitle = `Job from ${domain}`;
                const basicCompany = domain.split('.')[0];

                // Insert basic job
                const [jobResult] = await pool.execute(
                    'INSERT INTO jobs (slot, title, company, deadline, status, link, user_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
                    [slot || 0, basicTitle, basicCompany, null, 'Open', link, userId]
                );

                // Save any manually entered skills
                const newJobId = jobResult.insertId;
                if (skillsToSave.length > 0) {
                    for (const skill_name of skillsToSave) {
                        await pool.execute(
                            'INSERT INTO job_required_skills (job_id, skill_name) VALUES (?, ?)',
                            [newJobId, skill_name.trim()]
                        );
                    }
                }

                // Automatically create an application entry
                await pool.execute(
                    'INSERT INTO applications (user_id, job_id, status) VALUES (?, ?, ?)',
                    [userId, newJobId, 'Applied']
                );

                console.log('✅ Basic job created successfully');
                res.json({ success: true, message: 'Job added successfully (basic info)' });

            } catch (fallbackError) {
                console.error('Fallback job creation failed:', fallbackError);
                // If even basic creation fails, then redirect to manual entry
                return res.json({
                    manual: true,
                    link,
                    slot,
                    error: 'Please enter job details manually.',
                    required_skills: skillsToSave
                });
            }
        }
    } catch (error) {
        console.error('Error adding job:', error);
        res.status(500).json({ error: 'Error adding job' });
    }
});

// Manual job entry
app.post('/api/manual-entry', requireAuth, async (req, res) => {
    try {
        const { title, deadline, link, slot, company, required_skills } = req.body; // Add required_skills
        const userId = req.session.userId;

        // Convert empty deadline string to NULL for the database
        const finalDeadline = deadline === '' ? null : deadline;

        // Determine job status based on deadline
        const jobStatus = (finalDeadline && new Date(finalDeadline) > new Date()) ? 'Open' : 'Closed';

        // Insert new job
        const [jobResult] = await pool.execute(
            'INSERT INTO jobs (slot, title, company, deadline, status, link, user_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [slot, title, company, finalDeadline, jobStatus, link, userId] // Use provided company
        );

        // Save required skills
        const newJobId = jobResult.insertId;
        if (required_skills && Array.isArray(required_skills)) {
            for (const skill_name of required_skills) {
                await pool.execute(
                    'INSERT INTO job_required_skills (job_id, skill_name) VALUES (?, ?)',
                    [newJobId, skill_name.trim()]
                );
            }
        }

        // Automatically create an application entry for the new job
        await pool.execute(
            'INSERT INTO applications (user_id, job_id, status) VALUES (?, ?, ?)',
            [userId, newJobId, 'Applied']
        );

        res.json({ success: true });
    } catch (error) {
        console.error('Error adding manual job:', error);
        res.status(500).json({ error: 'Error adding job' });
    }
});

// Skill Management API

// Add a new skill
app.post('/api/skills', requireAuth, async (req, res) => {
    try {
        const { skill_name, skill_level } = req.body;
        const userId = req.session.userId;

        if (!skill_name) {
            return res.status(400).json({ error: 'Skill name is required' });
        }

        const [result] = await pool.execute(
            'INSERT INTO user_skills (user_id, skill_name, skill_level) VALUES (?, ?, ?)',
            [userId, skill_name, skill_level || null]
        );

        res.json({ success: true, id: result.insertId, message: 'Skill added successfully' });
    } catch (error) {
        console.error('Error adding skill:', error);
        res.status(500).json({ error: 'Error adding skill' });
    }
});

// Get all skills for the authenticated user
app.get('/api/skills', requireAuth, async (req, res) => {
    try {
        const [skills] = await pool.execute(
            'SELECT id, skill_name, skill_level FROM user_skills WHERE user_id = ?',
            [req.session.userId]
        );
        res.json(skills);
    } catch (error) {
        console.error('Error fetching skills:', error);
        res.status(500).json({ error: 'Error fetching skills' });
    }
});

// Update an existing skill
app.put('/api/skills/:skillId', requireAuth, async (req, res) => {
    try {
        const { skillId } = req.params;
        const { skill_name, skill_level } = req.body;
        const userId = req.session.userId;

        if (!skill_name && !skill_level) {
            return res.status(400).json({ error: 'No update data provided' });
        }

        let updateQuery = 'UPDATE user_skills SET ';
        const updateParams = [];

        if (skill_name) {
            updateQuery += 'skill_name = ?';
            updateParams.push(skill_name);
        }

        if (skill_level) {
            if (updateParams.length > 0) updateQuery += ', ';
            updateQuery += 'skill_level = ?';
            updateParams.push(skill_level);
        }

        updateQuery += ' WHERE id = ? AND user_id = ?';
        updateParams.push(skillId, userId);

        await pool.execute(updateQuery, updateParams);

        res.json({ success: true, message: 'Skill updated successfully' });
    } catch (error) {
        console.error('Error updating skill:', error);
        res.status(500).json({ error: 'Error updating skill' });
    }
});

// Delete a skill
app.delete('/api/skills/:skillId', requireAuth, async (req, res) => {
    try {
        const { skillId } = req.params;
        const userId = req.session.userId;

        await pool.execute(
            'DELETE FROM user_skills WHERE id = ? AND user_id = ?',
            [skillId, userId]
        );

        res.json({ success: true, message: 'Skill deleted successfully' });
    } catch (error) {
        console.error('Error deleting skill:', error);
        res.status(500).json({ error: 'Error deleting skill' });
    }
});

// Job Recommendation API - Generate search URLs for job platforms
app.get('/api/recommendations', requireAuth, async (req, res) => {
    try {
        const userId = req.session.userId;

        // 1. Fetch user skills
        const [userSkillsRows] = await pool.execute(
            'SELECT skill_name FROM user_skills WHERE user_id = ?',
            [userId]
        );
        const userSkills = userSkillsRows.map(row => row.skill_name);
        console.log('User Skills:', userSkills);

        if (userSkills.length === 0) {
            return res.json({ message: 'Add some skills to get recommendations!', jobPlatforms: [] });
        }

        // 2. Create search URLs for different job platforms
        const jobPlatforms = generateJobPlatformLinks(userSkills);

        res.json({ jobPlatforms });

    } catch (error) {
        console.error('Error fetching job recommendations:', error);
        res.status(500).json({ error: 'Error fetching job recommendations' });
    }
});

// Helper function to generate job platform search links
function generateJobPlatformLinks(skills) {
    // Combine skills into search query
    const skillsQuery = skills.join(' ');
    const skillsQueryEncoded = encodeURIComponent(skillsQuery);
    
    // Take top 3-5 most relevant skills for cleaner searches
    const topSkills = skills.slice(0, 5);
    const topSkillsQuery = topSkills.join(' ');
    const topSkillsEncoded = encodeURIComponent(topSkillsQuery);

    const platforms = [
        {
            name: 'LinkedIn',
            icon: 'fab fa-linkedin',
            skills: topSkills,
            searchUrl: `https://www.linkedin.com/jobs/search/?keywords=${topSkillsEncoded}&location=India`
        },
        {
            name: 'Naukri.com',
            icon: 'fas fa-briefcase',
            skills: topSkills,
            searchUrl: `https://www.naukri.com/jobs-in-india?k=${topSkillsEncoded}`
        },
        {
            name: 'Indeed',
            icon: 'fas fa-search',
            skills: topSkills,
            searchUrl: `https://in.indeed.com/jobs?q=${topSkillsEncoded}&l=India`
        },
        {
            name: 'Internshala',
            icon: 'fas fa-graduation-cap',
            skills: topSkills,
            searchUrl: `https://internshala.com/jobs/keywords-${topSkillsEncoded.replace(/%20/g, '-')}/`
        },
        {
            name: 'Glassdoor',
            icon: 'fas fa-door-open',
            skills: topSkills,
            searchUrl: `https://www.glassdoor.co.in/Job/jobs.htm?sc.keyword=${topSkillsEncoded}`
        },
        {
            name: 'Monster India',
            icon: 'fas fa-monster',
            skills: topSkills,
            searchUrl: `https://www.monsterindia.com/search/${topSkillsEncoded.replace(/%20/g, '-')}-jobs`
        },
        {
            name: 'Shine.com',
            icon: 'fas fa-star',
            skills: topSkills,
            searchUrl: `https://www.shine.com/job-search/${topSkillsEncoded.replace(/%20/g, '-')}-jobs`
        },
        {
            name: 'Foundit (Monster)',
            icon: 'fas fa-compass',
            skills: topSkills,
            searchUrl: `https://www.foundit.in/srp/results?query=${topSkillsEncoded}&locations=India`
        }
    ];

    return platforms;
}

// API for Skill Suggestions
app.get('/api/suggest-skills', requireAuth, async (req, res) => {
    try {
        const { query } = req.query;
        if (!query) {
            return res.json([]);
        }

        // In a real application, this would query a skills database or a predefined list.
        // For now, we'll use a mock list and filter it.
        const mockAllSkills = [
            "Python", "SQL", "React", "JavaScript", "Java", "Data Science",
            "Machine Learning", "Web Development", "Frontend Development",
            "Backend Development", "Cloud Computing", "AWS", "Azure",
            "DevOps", "Docker", "Kubernetes", "Project Management", "Agile",
            "Scrum", "SQL Server", "PostgreSQL", "MongoDB", "Node.js",
            "Express.js", "TypeScript", "C++", "C#", "Go", "Ruby",
            "Swift", "Kotlin", "Android Development", "iOS Development",
            "UI/UX Design", "Graphic Design", "Content Writing", "Marketing",
            "Sales", "Financial Analysis", "Business Intelligence", "Data Analysis",
            "Rust", "R Programming", "MATLAB", "Scala", "Perl", "Shell Scripting",
            "Angular", "Vue.js", "Svelte", "Next.js", "Nuxt.js", "Flutter", "React Native",
            "Electron.js", "Blazor", "Oracle Database", "Cassandra", "Redis", "Firebase",
            "Neo4j", "Hadoop", "Apache Spark", "Apache Kafka", "Elasticsearch",
            "Google Cloud Platform", "OpenStack", "Terraform", "Ansible", "Jenkins",
            "GitLab CI/CD", "Puppet", "Chef", "Penetration Testing", "Ethical Hacking",
            "Network Security", "Cryptography", "SIEM Tools", "IDS/IPS Systems",
            "Vulnerability Assessment", "Deep Learning", "Natural Language Processing",
            "Computer Vision", "Reinforcement Learning", "TensorFlow", "PyTorch",
            "Scikit-learn", "Pandas", "NumPy", "Power BI", "Tableau", "Snowflake", "ETL",
            "Git", "GitHub", "GitLab", "Jira", "Trello", "REST APIs", "GraphQL",
            "Microservices Architecture", "Design Patterns", "JUnit", "PyTest", "Selenium",
            "Cypress", "SVN", "Mercurial", "Blockchain", "Smart Contracts", "Solidity",
            "Ethereum", "Web3 Development", "AR/VR Development", "Unity", "Unreal Engine",
            "Robotics Programming", "ROS", "IoT Development", "Raspberry Pi", "Arduino",
            "MQTT", "Quantum Computing Basics"

        ];

        const suggestions = mockAllSkills.filter(skill =>
            skill.toLowerCase().startsWith(query.toLowerCase())
        ).slice(0, 10); // Limit to 10 suggestions

        res.json(suggestions);

    } catch (error) {
        console.error('Error fetching skill suggestions:', error);
        res.status(500).json({ error: 'Error fetching skill suggestions' });
    }
});

// Online Job Recommendation API (Simulated External Search)
app.get('/api/online-recommendations', requireAuth, async (req, res) => {
    try {
        const userId = req.session.userId;

        // 1. Fetch user skills
        const [userSkillsRows] = await pool.execute(
            'SELECT skill_name FROM user_skills WHERE user_id = ?',
            [userId]
        );
        const userSkills = userSkillsRows.map(row => row.skill_name);
        console.log('User Skills (for online recommendations):', userSkills); // Add this line

        if (userSkills.length === 0) {
            return res.json({ message: 'Add some skills to get online recommendations!', recommendations: [] });
        }

        // Simulate fetching jobs from external sources based on skills
        // In a real application, this would involve API calls to Indeed, LinkedIn, Glassdoor, etc.
        // For now, we'll create some mock recommendations with improved, but still illustrative, URLs.
        const mockOnlineJobs = [
            {
                id: 'online-1',
                title: `Remote ${userSkills[0] || 'Tech'} Specialist`,
                company: 'Global Innovations Inc.',
                link: `https://www.indeed.com/jobs?q=${userSkills[0] || 'tech'}`,
                deadline: new Date(new Date().setDate(new Date().getDate() + 20)).toISOString().split('T')[0],
                job_status: 'Open',
                required_skills: `${userSkills.join(',')}, Project Management`
            },
            {
                id: 'online-2',
                title: `${userSkills[0] || 'Software'} Engineer (Entry Level)`,
                company: 'Future Solutions Ltd.',
                link: `https://www.linkedin.com/jobs/search/?keywords=${userSkills[0] || 'software'}`,
                deadline: new Date(new Date().setDate(new Date().getDate() + 15)).toISOString().split('T')[0],
                job_status: 'Open',
                required_skills: `${userSkills.join(',')}, Problem Solving`
            }
        ];
        console.log('Mock Online Jobs Generated:', mockOnlineJobs); // Add this line

        // Filter out mock jobs that are similar to already applied jobs (optional, for more realistic simulation)
        // This would require fetching all applied jobs and comparing titles/links.
        // For simplicity, we'll just return the mock jobs for now.

        res.json({ recommendations: mockOnlineJobs });

    } catch (error) {
        console.error('Error fetching online job recommendations:', error);
        res.status(500).json({ error: 'Error fetching online job recommendations' });
    }
});

// Delete a job
app.delete('/api/delete-job/:jobId', requireAuth, async (req, res) => {
    try {
        const { jobId } = req.params;
        const userId = req.session.userId;

        await pool.execute(
            'DELETE FROM jobs WHERE id = ? AND user_id = ?',
            [jobId, userId]
        );

        res.json({ success: true });
    } catch (error) {
        console.error('Error deleting job:', error);
        res.status(500).json({ error: 'Error deleting job' });
    }
});

// Submit a new job application
app.post('/api/applications', requireAuth, async (req, res) => {
    try {
        const { job_id, notes } = req.body;
        const userId = req.session.userId;

        await pool.execute(
            'INSERT INTO applications (user_id, job_id, status, notes) VALUES (?, ?, ?, ?)',
            [userId, job_id, 'Applied', notes || null]
        );

        res.json({ success: true, message: 'Application submitted successfully' });
    } catch (error) {
        console.error('Error submitting application:', error);
        res.status(500).json({ error: 'Error submitting application' });
    }
});

// Helper function to update job statuses based on deadlines
async function updateJobStatuses(userId) {
    try {
        // Update jobs to 'Closed' if deadline has passed
        await pool.execute(
            `UPDATE jobs 
             SET status = 'Closed' 
             WHERE user_id = ? 
             AND deadline IS NOT NULL 
             AND deadline < NOW() 
             AND status = 'Open'`,
            [userId]
        );
        
        // Update jobs to 'Open' if deadline is in the future
        await pool.execute(
            `UPDATE jobs 
             SET status = 'Open' 
             WHERE user_id = ? 
             AND deadline IS NOT NULL 
             AND deadline >= NOW() 
             AND status = 'Closed'`,
            [userId]
        );
    } catch (error) {
        console.error('Error updating job statuses:', error);
    }
}

// Get all applications for the authenticated user
app.get('/api/applications', requireAuth, async (req, res) => {
    try {
        const userId = req.session.userId;
        
        // Update job statuses based on deadlines before fetching
        await updateJobStatuses(userId);
        
        const [applications] = await pool.execute(
            `SELECT 
                a.id AS application_id,
                a.application_date,
                a.status AS application_status,
                a.notes,
                j.id AS job_id,
                j.title AS job_title,
                j.company,
                j.link,
                j.deadline AS job_deadline,
                j.status AS job_status, -- This is the Open/Closed status from the jobs table
                GROUP_CONCAT(jrs.skill_name SEPARATOR ', ') AS required_skills
            FROM applications a
            JOIN jobs j ON a.job_id = j.id
            LEFT JOIN job_required_skills jrs ON j.id = jrs.job_id
            WHERE a.user_id = ?
            GROUP BY a.id, j.id
            ORDER BY a.id ASC
            `,
            [userId]
        );
        res.json(applications);
    } catch (error) {
        console.error('Error fetching applications:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Update a job application's status or notes
app.put('/api/applications/:applicationId', requireAuth, async (req, res) => {
    try {
        const { applicationId } = req.params;
        const { status, notes } = req.body;
        const userId = req.session.userId;

        if (!status && !notes) {
            return res.status(400).json({ error: 'No update data provided' });
        }

        let updateQuery = 'UPDATE applications SET ';
        const updateParams = [];

        if (status) {
            updateQuery += 'status = ?';
            updateParams.push(status);
        }

        if (notes) {
            if (updateParams.length > 0) updateQuery += ', ';
            updateQuery += 'notes = ?';
            updateParams.push(notes);
        }

        updateQuery += ' WHERE id = ? AND user_id = ?';
        updateParams.push(applicationId, userId);

        await pool.execute(updateQuery, updateParams);

        res.json({ success: true, message: 'Application updated successfully' });
    } catch (error) {
        console.error('Error updating application:', error);
        res.status(500).json({ error: 'Error updating application' });
    }
});

// Search and filter applications
app.get('/api/applications/search', requireAuth, async (req, res) => {
    try {
        const userId = req.session.userId;
        const { search, status, skill } = req.query;

        // Update job statuses based on deadlines before searching
        await updateJobStatuses(userId);

        let query = `
            SELECT 
                a.id AS application_id,
                a.application_date,
                a.status AS application_status,
                a.notes,
                j.id AS job_id,
                j.title AS job_title,
                j.company,
                j.link,
                j.deadline AS job_deadline,
                j.status AS job_status, -- This is the Open/Closed status from the jobs table
                GROUP_CONCAT(DISTINCT jrs.skill_name SEPARATOR ', ') AS required_skills
            FROM applications a
            JOIN jobs j ON a.job_id = j.id
            LEFT JOIN job_required_skills jrs ON j.id = jrs.job_id
            WHERE a.user_id = ?
        `;
        const queryParams = [userId];

        if (search) {
            query += `
                AND (j.title LIKE ? OR j.company LIKE ? OR jrs.skill_name LIKE ?)
            `;
            const searchTerm = `%${search}%`;
            queryParams.push(searchTerm, searchTerm, searchTerm);
        }

        if (status) {
            query += `
                AND j.status = ?
            `;
            queryParams.push(status);
        }

        if (skill) {
            let skillsToFilter = [];
            if (Array.isArray(skill)) {
                skillsToFilter = skill.map(s => s.trim().toLowerCase()).filter(s => s !== '');
            } else {
                skillsToFilter = skill.split(',').map(s => s.trim().toLowerCase()).filter(s => s !== '');
            }

            if (skillsToFilter.length > 0) {
                const skillConditions = skillsToFilter.map(() => `LOWER(jrs.skill_name) LIKE ?`).join(' OR ');
                query += `
                    AND (${skillConditions})
                `;
                skillsToFilter.forEach(s => queryParams.push(`%${s}%`));
            }
        }

        query += `
            GROUP BY a.id, j.id
            ORDER BY a.id ASC
        `;
        console.log('Applications Search Query:', query);
        console.log('Applications Search Query Params:', queryParams);
        const [applications] = await pool.execute(query, queryParams);
        res.json(applications);
    } catch (error) {
        console.error('Error searching applications:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get jobs that the authenticated user has not yet applied to
app.get('/api/jobs/unapplied', requireAuth, async (req, res) => {
    try {
        const [unappliedJobs] = await pool.execute(
            `SELECT j.* FROM jobs j
            LEFT JOIN applications a ON j.id = a.job_id AND a.user_id = ?
            WHERE a.id IS NULL`,
            [req.session.userId]
        );
        res.json(unappliedJobs);
    } catch (error) {
        console.error('Error fetching unapplied jobs:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Search and filter unapplied jobs
app.get('/api/jobs/unapplied/search', requireAuth, async (req, res) => {
    try {
        const userId = req.session.userId;
        const { search, status, skill } = req.query;

        let query = `
            SELECT DISTINCT
                j.id,
                j.title,
                j.company,
                j.link,
                j.deadline,
                j.status,
                GROUP_CONCAT(DISTINCT jrs.skill_name SEPARATOR ', ') AS required_skills
            FROM jobs j
            LEFT JOIN applications a ON j.id = a.job_id AND a.user_id = ?
            LEFT JOIN job_required_skills jrs ON j.id = jrs.job_id
            WHERE a.id IS NULL AND j.user_id = ?
        `;
        const queryParams = [userId, userId];

        if (search) {
            query += `
                AND (j.title LIKE ? OR j.company LIKE ? OR jrs.skill_name LIKE ?)
            `;
            const searchTerm = `%${search}%`;
            queryParams.push(searchTerm, searchTerm, searchTerm);
        }

        if (status) {
            query += `
                AND j.status = ?
            `;
            queryParams.push(status);
        }

        if (skill) {
            let skillsToFilter = [];
            if (Array.isArray(skill)) {
                skillsToFilter = skill.map(s => s.trim().toLowerCase()).filter(s => s !== '');
            } else {
                skillsToFilter = skill.split(',').map(s => s.trim().toLowerCase()).filter(s => s !== '');
            }

            if (skillsToFilter.length > 0) {
                const skillConditions = skillsToFilter.map(() => `LOWER(jrs.skill_name) LIKE ?`).join(' OR ');
                query += `
                    AND (${skillConditions})
                `;
                skillsToFilter.forEach(s => queryParams.push(`%${s}%`));
            }
        }

        query += `
            GROUP BY j.id
            ORDER BY j.created_at DESC
        `;
        console.log('Unapplied Jobs Search Query:', query);
        console.log('Unapplied Jobs Search Query Params:', queryParams);
        const [jobs] = await pool.execute(query, queryParams);
        res.json(jobs);
    } catch (error) {
        console.error('Error searching unapplied jobs:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Event Management APIs
// Get all events for the authenticated user
app.get('/api/events', requireAuth, async (req, res) => {
    try {
        const userId = req.session.userId;
        const [events] = await pool.execute(
            'SELECT id, title, date, time, description FROM events WHERE user_id = ? ORDER BY date, time',
            [userId]
        );
        res.json(events);
    } catch (error) {
        console.error('Error fetching events:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Add a new event
app.post('/api/events', requireAuth, async (req, res) => {
    try {
        const { title, date, time, description } = req.body;
        const userId = req.session.userId;

        if (!title || !date) {
            return res.status(400).json({ error: 'Event title and date are required' });
        }

        const [result] = await pool.execute(
            'INSERT INTO events (user_id, title, date, time, description) VALUES (?, ?, ?, ?, ?)',
            [userId, title, date, time || null, description || null]
        );

        res.json({ success: true, id: result.insertId, message: 'Event added successfully' });
    } catch (error) {
        console.error('Error adding event:', error);
        res.status(500).json({ error: 'Error adding event' });
    }
});

// Delete an event
app.delete('/api/events/:eventId', requireAuth, async (req, res) => {
    try {
        const { eventId } = req.params;
        const userId = req.session.userId;

        await pool.execute(
            'DELETE FROM events WHERE id = ? AND user_id = ?',
            [eventId, userId]
        );

        res.json({ success: true, message: 'Event deleted successfully' });
    } catch (error) {
        console.error('Error deleting event:', error);
        res.status(500).json({ error: 'Error deleting event' });
    }
});

// Mark a job deadline as complete (simplified for now)
app.put('/api/jobs/:jobId/mark-complete', requireAuth, async (req, res) => {
    try {
        const { jobId } = req.params;
        const userId = req.session.userId;

        console.log(`Mark complete requested for job ${jobId} by user ${userId}`);

        // First, check if the deadline_completed column exists, if not add it
        try {
            // Try to select the column to see if it exists
            await pool.execute('SELECT deadline_completed FROM jobs LIMIT 1');
        } catch (columnError) {
            if (columnError.code === 'ER_BAD_FIELD_ERROR') {
                console.log('Adding deadline_completed column to jobs table...');
                await pool.execute('ALTER TABLE jobs ADD COLUMN deadline_completed BOOLEAN DEFAULT FALSE');
                console.log('deadline_completed column added successfully');
            }
        }

        // Verify the job exists and belongs to the user
        const [jobs] = await pool.execute(
            'SELECT id, title, company FROM jobs WHERE id = ? AND user_id = ?',
            [jobId, userId]
        );

        if (jobs.length === 0) {
            return res.status(404).json({ error: 'Job not found' });
        }

        // Mark the job as complete
        await pool.execute(
            'UPDATE jobs SET deadline_completed = TRUE WHERE id = ? AND user_id = ?',
            [jobId, userId]
        );

        console.log(`Job "${jobs[0].title}" at ${jobs[0].company} marked as complete`);
        res.json({ success: true, message: 'Job deadline marked as complete' });
    } catch (error) {
        console.error('Error marking job deadline complete:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get upcoming deadlines for notifications (within 7 days)
app.get('/api/notifications/deadlines', requireAuth, async (req, res) => {
    try {
        const userId = req.session.userId;
        const today = new Date();
        const sevenDaysFromNow = new Date();
        sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);

        console.log(`Notification API called for user ${userId}`);
        console.log(`Today: ${today.toISOString().split('T')[0]}`);
        console.log(`Seven days from now: ${sevenDaysFromNow.toISOString().split('T')[0]}`);

        // Try to exclude completed deadlines if column exists
        let upcomingDeadlines;
        try {
            const [result] = await pool.execute(
                `SELECT j.id, j.title, j.company, j.deadline, j.status,
                        DATEDIFF(j.deadline, CURDATE()) as days_until_deadline
                 FROM jobs j
                 WHERE j.user_id = ? 
                 AND j.deadline IS NOT NULL 
                 AND j.deadline >= CURDATE()
                 AND j.deadline <= DATE_ADD(CURDATE(), INTERVAL 7 DAY)
                 AND (j.deadline_completed = FALSE OR j.deadline_completed IS NULL)
                 ORDER BY j.deadline ASC`,
                [userId]
            );
            upcomingDeadlines = result;
        } catch (columnError) {
            if (columnError.code === 'ER_BAD_FIELD_ERROR') {
                // Column doesn't exist, query without it
                const [result] = await pool.execute(
                    `SELECT j.id, j.title, j.company, j.deadline, j.status,
                            DATEDIFF(j.deadline, CURDATE()) as days_until_deadline
                     FROM jobs j
                     WHERE j.user_id = ? 
                     AND j.deadline IS NOT NULL 
                     AND j.deadline >= CURDATE()
                     AND j.deadline <= DATE_ADD(CURDATE(), INTERVAL 7 DAY)
                     ORDER BY j.deadline ASC`,
                    [userId]
                );
                upcomingDeadlines = result;
            } else {
                throw columnError;
            }
        }

        console.log(`Found ${upcomingDeadlines.length} upcoming deadlines:`, upcomingDeadlines);

        res.json({ deadlines: upcomingDeadlines });
    } catch (error) {
        console.error('Error fetching upcoming deadlines:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get calendar data for a specific month
app.get('/api/calendar/:year/:month', requireAuth, async (req, res) => {
    try {
        const { year, month } = req.params;
        const userId = req.session.userId;

        // Get first and last day of the month
        const firstDay = new Date(year, month - 1, 1);
        const lastDay = new Date(year, month, 0);

        console.log(`Calendar API called for ${year}-${month}, user ${userId}`);
        console.log(`Date range: ${firstDay.toISOString().split('T')[0]} to ${lastDay.toISOString().split('T')[0]}`);

        // Try to get deadline_completed column, but handle gracefully if it doesn't exist
        let deadlines;
        try {
            const [result] = await pool.execute(
                `SELECT j.id, j.title, j.company, j.deadline, j.status, j.link, j.deadline_completed,
                        DAY(j.deadline) as deadline_day,
                        GROUP_CONCAT(DISTINCT jrs.skill_name SEPARATOR ', ') as required_skills
                 FROM jobs j
                 LEFT JOIN job_required_skills jrs ON j.id = jrs.job_id
                 WHERE j.user_id = ? 
                 AND j.deadline IS NOT NULL 
                 AND YEAR(j.deadline) = ? 
                 AND MONTH(j.deadline) = ?
                 GROUP BY j.id
                 ORDER BY j.deadline ASC`,
                [userId, year, month]
            );
            deadlines = result;
        } catch (columnError) {
            if (columnError.code === 'ER_BAD_FIELD_ERROR') {
                // Column doesn't exist, query without it
                const [result] = await pool.execute(
                    `SELECT j.id, j.title, j.company, j.deadline, j.status, j.link,
                            DAY(j.deadline) as deadline_day,
                            GROUP_CONCAT(DISTINCT jrs.skill_name SEPARATOR ', ') as required_skills
                     FROM jobs j
                     LEFT JOIN job_required_skills jrs ON j.id = jrs.job_id
                     WHERE j.user_id = ? 
                     AND j.deadline IS NOT NULL 
                     AND YEAR(j.deadline) = ? 
                     AND MONTH(j.deadline) = ?
                     GROUP BY j.id
                     ORDER BY j.deadline ASC`,
                    [userId, year, month]
                );
                deadlines = result;
            } else {
                throw columnError;
            }
        }

        console.log(`Found ${deadlines.length} calendar deadlines:`, deadlines);

        res.json({ deadlines });
    } catch (error) {
        console.error('Error fetching calendar data:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Resume Management API

// Upload resume
app.post('/api/resume/upload', requireAuth, upload.single('resume'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        const userId = req.session.userId;
        const { filename, originalname, path: filePath, size, mimetype } = req.file;

        // Delete existing resume if any
        const [existingResumes] = await pool.execute(
            'SELECT file_path FROM resumes WHERE user_id = ?',
            [userId]
        );

        if (existingResumes.length > 0) {
            // Delete old file from filesystem
            const oldFilePath = existingResumes[0].file_path;
            if (fs.existsSync(oldFilePath)) {
                fs.unlinkSync(oldFilePath);
            }

            // Delete old record from database
            await pool.execute('DELETE FROM resumes WHERE user_id = ?', [userId]);
        }

        // Insert new resume record
        await pool.execute(
            'INSERT INTO resumes (user_id, filename, original_filename, file_path, file_size, mime_type) VALUES (?, ?, ?, ?, ?, ?)',
            [userId, filename, originalname, filePath, size, mimetype]
        );

        res.json({ success: true, message: 'Resume uploaded successfully' });
    } catch (error) {
        console.error('Error uploading resume:', error);
        res.status(500).json({ error: 'Error uploading resume' });
    }
});

// Get current resume info
app.get('/api/resume', requireAuth, async (req, res) => {
    try {
        const userId = req.session.userId;

        const [resumes] = await pool.execute(
            'SELECT original_filename as filename, upload_date FROM resumes WHERE user_id = ? ORDER BY upload_date DESC LIMIT 1',
            [userId]
        );

        if (resumes.length > 0) {
            res.json({ success: true, resume: resumes[0] });
        } else {
            res.json({ success: false, message: 'No resume found' });
        }
    } catch (error) {
        console.error('Error fetching resume:', error);
        res.status(500).json({ error: 'Error fetching resume' });
    }
});

// View/download resume
app.get('/api/resume/view', requireAuth, async (req, res) => {
    try {
        const userId = req.session.userId;

        const [resumes] = await pool.execute(
            'SELECT file_path, original_filename, mime_type FROM resumes WHERE user_id = ? ORDER BY upload_date DESC LIMIT 1',
            [userId]
        );

        if (resumes.length === 0) {
            return res.status(404).json({ error: 'Resume not found' });
        }

        const resume = resumes[0];

        if (!fs.existsSync(resume.file_path)) {
            return res.status(404).json({ error: 'Resume file not found' });
        }

        res.setHeader('Content-Type', resume.mime_type);
        res.setHeader('Content-Disposition', `inline; filename="${resume.original_filename}"`);

        const fileStream = fs.createReadStream(resume.file_path);
        fileStream.pipe(res);
    } catch (error) {
        console.error('Error viewing resume:', error);
        res.status(500).json({ error: 'Error viewing resume' });
    }
});

// Delete resume
app.delete('/api/resume', requireAuth, async (req, res) => {
    try {
        const userId = req.session.userId;

        const [resumes] = await pool.execute(
            'SELECT file_path FROM resumes WHERE user_id = ?',
            [userId]
        );

        if (resumes.length === 0) {
            return res.status(404).json({ error: 'Resume not found' });
        }

        const filePath = resumes[0].file_path;

        // Delete file from filesystem
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }

        // Delete record from database
        await pool.execute('DELETE FROM resumes WHERE user_id = ?', [userId]);

        res.json({ success: true, message: 'Resume deleted successfully' });
    } catch (error) {
        console.error('Error deleting resume:', error);
        res.status(500).json({ error: 'Error deleting resume' });
    }
});

// Login API
app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        const [users] = await pool.execute(
            'SELECT * FROM users WHERE email = ?',
            [email]
        );

        if (users.length === 0) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const user = users[0];
        const isValidPassword = await bcrypt.compare(password, user.password);

        if (!isValidPassword) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        req.session.userId = user.id;
        res.json({ success: true });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Login failed' });
    }
});

// Signup API
app.post('/api/signup', async (req, res) => {
    try {
        const { email, password } = req.body;

        // Check if user already exists
        const [existingUsers] = await pool.execute(
            'SELECT id FROM users WHERE email = ?',
            [email]
        );

        if (existingUsers.length > 0) {
            return res.status(400).json({ error: 'User already exists' });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 12);

        // Create new user
        await pool.execute(
            'INSERT INTO users (email, password) VALUES (?, ?)',
            [email, hashedPassword]
        );

        res.json({ success: true });
    } catch (error) {
        console.error('Signup error:', error);
        res.status(500).json({ error: 'Signup failed' });
    }
});

// Logout API (both GET and POST for compatibility)
app.get('/api/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            console.error('Error destroying session:', err);
        }
        res.redirect('/');
    });
});

app.post('/api/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            console.error('Error destroying session:', err);
            return res.status(500).json({ error: 'Logout failed' });
        }
        res.json({ success: true });
    });
});

// Serve static HTML files
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

app.get('/signup', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'signup.html'));
});

app.get('/dashboard', requireAuth, (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});

app.get('/manual-entry', requireAuth, (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'manual-entry.html'));
});

// Start server
async function startServer() {
    await initializeDatabase();

    app.listen(PORT, () => {
        console.log(`🚀 Server running on http://localhost:${PORT}`);
        console.log(`📝 Make sure the Python parser service is running on port 5000`);
    });
}

startServer(); 