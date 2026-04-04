# Job Tracker - Clean Project Structure

## 📁 Project Overview

```
job-tracker/
├── 📂 Backend (Node.js)
│   ├── server.js                 # Main Express server
│   ├── package.json             # Node.js dependencies
│   ├── package-lock.json        # Dependency lock file
│   └── .env                     # Environment variables (Aiven DB)
│
├── 📂 Frontend (HTML/CSS/JS)
│   └── public/
│       ├── 📄 HTML Pages
│       │   ├── index.html       # Landing page
│       │   ├── login.html       # User login
│       │   ├── signup.html      # User registration
│       │   ├── dashboard.html   # Main dashboard
│       │   ├── calendar.html    # Calendar view
│       │   ├── manual-entry.html # Manual job entry
│       │   ├── resume-upload.html # Resume upload
│       │   └── about.html       # About page
│       │
│       ├── 📂 css/
│       │   └── style.css        # Main stylesheet
│       │
│       ├── 📂 js/
│       │   ├── skill-progress.js      # Skill matching logic
│       │   ├── skill-progress-simple.js # Simplified skill progress
│       │   └── resume-inject.js       # Resume functionality
│       │
│       └── 📂 images/           # Static images
│
├── 📂 Python Parser Service
│   ├── parser_service.py        # Flask parser service
│   ├── job_parser.py           # Job parsing logic
│   └── parser_service/         # Microservice (Docker ready)
│       ├── app.py              # Flask app
│       ├── requirements.txt    # Python dependencies
│       ├── Dockerfile          # Docker container
│       └── .dockerignore       # Docker ignore file
│
├── 📂 Utilities
│   ├── start-services.bat      # Start all services (Windows)
│   ├── start-services.sh       # Start all services (Linux/Mac)
│   ├── test-db-connection.js   # Database connection test
│   └── cleanup-project.bat     # Project cleanup script
│
├── 📂 Data Storage
│   └── uploads/                # Resume file uploads
│
└── 📂 Configuration
    ├── .gitignore              # Git ignore rules
    ├── README.md               # Project documentation
    └── PROJECT_STRUCTURE.md    # This file
```

## 🚀 Core Files Explained

### Backend (Node.js)
- **server.js** - Main Express server with all API endpoints
- **package.json** - Dependencies: express, mysql2, multer, bcryptjs, etc.
- **.env** - Aiven MySQL database credentials

### Frontend
- **dashboard.html** - Main application interface with job management
- **style.css** - Complete styling for all pages
- **skill-progress.js** - Skill matching and progress calculations

### Python Parser
- **parser_service.py** - Standalone Flask service for job parsing
- **job_parser.py** - Core parsing logic for different job sites

## 🗑️ Removed Files

### Test Files (No longer needed)
- All `test-*.js` and `test-*.bat` files
- Debug and development scripts
- Old database setup scripts

### Docker Files (Using direct deployment)
- Dockerfile, docker-compose.yml
- Docker deployment scripts and documentation

### MySQL Setup (Using Aiven cloud database)
- Local MySQL installation scripts
- MySQL Workbench setup guides

### Old Versions
- Backup HTML files
- Old CSS files
- Duplicate documentation

## 🔧 How to Run

1. **Install Dependencies:**
   ```bash
   npm install
   ```

2. **Start the Application:**
   ```bash
   npm start
   ```

3. **Start Parser Service (Optional):**
   ```bash
   python parser_service.py
   ```

4. **Access Application:**
   - Main App: http://localhost:3000
   - Dashboard: http://localhost:3000/dashboard.html

## 📊 Database

- **Provider:** Aiven (Cloud MySQL)
- **Connection:** Configured in .env file
- **Tables:** Auto-created on first run

## 🎯 Key Features

- ✅ Job application tracking
- ✅ Skill management and matching
- ✅ Calendar view with deadlines
- ✅ Resume upload and management
- ✅ Job recommendations from multiple platforms
- ✅ Automatic job parsing (Internshala, LinkedIn, etc.)

## 📝 Notes

- Project is now clean and organized
- All unnecessary files removed
- Ready for production deployment
- Easy to maintain and extend