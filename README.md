# 🎯 JobTracker - Your Ultimate Job Application Manager

A comprehensive web application to track, manage, and organize your job applications with an intuitive dashboard, resume parsing, and deadline notifications.

![JobTracker Dashboard](https://img.shields.io/badge/Status-Production%20Ready-brightgreen)
![Node.js](https://img.shields.io/badge/Node.js-18.x-green)
![Python](https://img.shields.io/badge/Python-3.8+-blue)
![MySQL](https://img.shields.io/badge/Database-MySQL-orange)

## ✨ Features

### 🎨 **Modern UI/UX**
- **Dark/Light Mode Toggle** - Creative animated toggle with shooting stars effect
- **Responsive Design** - Works perfectly on desktop, tablet, and mobile
- **Floating Animations** - Interactive job hunt themed elements
- **Clean Dashboard** - Intuitive job management interface

### 📊 **Job Management**
- **Add Jobs** - Manual entry or URL parsing
- **Track Applications** - Monitor application status and progress
- **Skill Matching** - Visual skill progress indicators
- **Status Filtering** - Filter by Open/Closed/Applied status
- **Deadline Tracking** - Never miss application deadlines

### 🤖 **Smart Features**
- **Resume Upload & Parsing** - Extract skills automatically from resumes
- **Job URL Parsing** - Parse job details from popular job sites
- **Skill Recommendations** - Get job recommendations based on your skills
- **Calendar Integration** - View deadlines in calendar format
- **Notifications** - Real-time deadline alerts

### 🔧 **Technical Features**
- **Dual Architecture** - Node.js backend + Python parser service
- **Secure Authentication** - Session-based user management
- **File Upload** - Resume storage and processing
- **RESTful API** - Clean API architecture
- **Database Integration** - MySQL with connection pooling

## 🚀 Quick Start

### Prerequisites
- Node.js 18.x or higher
- Python 3.8 or higher
- MySQL database (local or cloud)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/Aakashsusar/JobTracker.git
   cd JobTracker
   ```

2. **Install Node.js dependencies**
   ```bash
   npm install
   ```

3. **Install Python dependencies**
   ```bash
   pip install -r requirements.txt
   ```

4. **Set up environment variables**
   ```bash
   cp .env.production .env
   # Edit .env with your database credentials
   ```

5. **Start the application**
   ```bash
   # Option 1: Start both services together
   npm run start-all
   
   # Option 2: Start services separately
   npm start                    # Node.js API (port 3000)
   python parser_service.py     # Python parser (port 5000)
   ```

6. **Access the application**
   - Open your browser and go to `http://localhost:3000`
   - Create an account and start tracking your job applications!

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   Node.js API   │    │  Python Parser  │
│   (HTML/CSS/JS) │◄──►│   (Express.js)  │◄──►│   (Flask)       │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                                │
                                ▼
                       ┌─────────────────┐
                       │   MySQL DB      │
                       │   (Aiven Cloud) │
                       └─────────────────┘
```

## 📁 Project Structure

```
JobTracker/
├── 📂 public/                 # Frontend files
│   ├── 📂 css/               # Stylesheets
│   ├── 📂 js/                # Client-side JavaScript
│   ├── 📄 index.html         # Landing page
│   ├── 📄 dashboard.html     # Main dashboard
│   └── 📄 ...               # Other pages
├── 📂 parser_service/        # Python parser microservice
├── 📂 uploads/              # Resume uploads (gitignored)
├── 📄 server.js             # Main Node.js server
├── 📄 parser_service.py     # Python parser service
├── 📄 package.json          # Node.js dependencies
├── 📄 requirements.txt      # Python dependencies
└── 📄 ecosystem.config.js   # PM2 configuration
```

## 🌐 Deployment

### AWS EC2 Deployment

1. **Launch EC2 Instance**
   - Ubuntu 22.04 LTS
   - t3.small or larger
   - Configure security groups (ports 22, 80, 443)

2. **Deploy using the provided script**
   ```bash
   chmod +x deploy.sh
   ./deploy.sh
   ```

3. **Configure Nginx**
   ```bash
   sudo cp nginx.conf /etc/nginx/sites-available/job-tracker
   sudo ln -s /etc/nginx/sites-available/job-tracker /etc/nginx/sites-enabled/
   sudo systemctl restart nginx
   ```

4. **Start with PM2**
   ```bash
   pm2 start ecosystem.config.js
   pm2 save
   pm2 startup
   ```

### Environment Variables

```env
# Database Configuration
DB_HOST=your-database-host
DB_USER=your-username
DB_PASSWORD=your-password
DB_NAME=job_tracker

# Application
NODE_ENV=production
PORT=3000
SESSION_SECRET=your-secret-key
```

## 🎨 Features Showcase

### Dark Mode Toggle
- Creative sun/moon animation
- Twinkling stars effect
- Shooting stars on activation
- Persistent across all pages

### Job Dashboard
- Clean card-based layout
- Real-time skill matching
- Status indicators
- Quick actions

### Resume Parser
- Automatic skill extraction
- PDF/DOC support
- Progress indicators
- Skill categorization

## 🛠️ API Endpoints

### Authentication
- `POST /api/register` - User registration
- `POST /api/login` - User login
- `GET /api/logout` - User logout

### Jobs
- `GET /api/jobs` - Get user's jobs
- `POST /api/jobs` - Add new job
- `PUT /api/jobs/:id` - Update job
- `DELETE /api/jobs/:id` - Delete job

### Applications
- `GET /api/applications` - Get applications
- `POST /api/applications` - Add application

### Resume
- `POST /api/resume/upload` - Upload resume
- `GET /api/resume/skills` - Get extracted skills

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **UI Inspiration** - Modern job search platforms
- **Icons** - Font Awesome
- **Fonts** - Google Fonts (Inter, Poppins)
- **Database** - Aiven Cloud MySQL
- **Deployment** - AWS EC2

## 📞 Support

If you have any questions or need help with setup, please open an issue or contact:

- **GitHub Issues** - [Create an issue](https://github.com/Aakashsusar/JobTracker/issues)
- **Email** - [Your email here]

---

**Made with ❤️ for job seekers everywhere**

⭐ **Star this repository if it helped you land your dream job!** ⭐