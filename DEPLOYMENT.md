# Deployment Guide

This guide will help you deploy the Job Tracker application to GitHub and Render.

## 🚀 Quick Start

### 1. GitHub Repository Setup

1. **Fork the Repository**
   ```bash
   # Clone the repository
   git clone https://github.com/Aakashsusar/JobTracker.git
   cd JobTracker
   
   # Add your changes
   git add .
   git commit -m "Update for Render deployment"
   git push origin main
   ```

2. **Create a New Repository on GitHub**
   - Go to GitHub and create a new repository
   - Don't initialize with README (we already have one)
   - Copy the repository URL

3. **Push to Your Repository**
   ```bash
   git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
   git branch -M main
   git push -u origin main
   ```

### 2. Render Deployment

#### Option A: Automatic Deployment with render.yaml

1. **Connect to Render**
   - Go to [Render Dashboard](https://dashboard.render.com/)
   - Click "New +" and select "Blueprint"
   - Connect your GitHub repository
   - Render will automatically detect the `render.yaml` file

2. **Configure Environment Variables**
   - In the Render dashboard, go to your service
   - Navigate to "Environment" tab
   - Add the following variables:
     ```
     DB_HOST=your-mysql-host
     DB_USER=your-database-user
     DB_PASSWORD=your-database-password
     DB_NAME=job_tracker
     SESSION_SECRET=your-secure-random-string
     ```

3. **Deploy**
   - Render will automatically deploy both services
   - The main app will be available at: `https://your-app-name.onrender.com`
   - The parser service will be available at: `https://your-parser-name.onrender.com`

#### Option B: Manual Deployment

1. **Deploy Main Application**
   - Create a new "Web Service" in Render
   - Connect your GitHub repository
   - Set build command: `npm install`
   - Set start command: `npm start`
   - Add environment variables as listed above

2. **Deploy Parser Service**
   - Create another "Web Service" in Render
   - Connect the same GitHub repository
   - Set build command: `pip install -r requirements.txt`
   - Set start command: `python parser_service.py`
   - Set environment variable: `PORT=10000`

### 3. Database Setup

#### Option A: Use Render's MySQL Database

1. **Create Database in Render**
   - In Render dashboard, create a new "MySQL" database
   - Note down the connection details
   - Update environment variables with these details

#### Option B: Use External MySQL Database

1. **Set up MySQL Database**
   ```sql
   CREATE DATABASE job_tracker;
   CREATE USER 'job_tracker_user'@'%' IDENTIFIED BY 'your_password';
   GRANT ALL PRIVILEGES ON job_tracker.* TO 'job_tracker_user'@'%';
   FLUSH PRIVILEGES;
   ```

2. **Update Environment Variables**
   - Set `DB_HOST` to your MySQL server host
   - Set `DB_USER` to your database username
   - Set `DB_PASSWORD` to your database password
   - Set `DB_NAME` to `job_tracker`

## 🔧 Environment Variables

| Variable | Description | Required | Example |
|----------|-------------|----------|---------|
| `DB_HOST` | MySQL database host | Yes | `localhost` or `your-db-host.com` |
| `DB_USER` | Database username | Yes | `job_tracker_user` |
| `DB_PASSWORD` | Database password | Yes | `your_secure_password` |
| `DB_NAME` | Database name | Yes | `job_tracker` |
| `DB_PORT` | Database port | No | `3306` |
| `SESSION_SECRET` | Session secret key | Yes | `random-secure-string-here` |
| `PORT` | Application port | No | `10000` |
| `NODE_ENV` | Environment | No | `production` |

## 🐛 Troubleshooting

### Common Issues

1. **Build Fails**
   - Check that all dependencies are in `package.json`
   - Verify Python requirements in `requirements.txt`
   - Check build logs in Render dashboard

2. **Database Connection Error**
   - Verify database credentials
   - Check if database is accessible from Render
   - Ensure database exists and user has permissions

3. **Parser Service Not Responding**
   - Check if parser service is deployed
   - Verify `PARSER_SERVICE_URL` environment variable
   - Check parser service logs

4. **Application Not Starting**
   - Check start command in Render
   - Verify all environment variables are set
   - Check application logs

### Debug Steps

1. **Check Logs**
   - Go to Render dashboard
   - Click on your service
   - Navigate to "Logs" tab
   - Look for error messages

2. **Test Locally**
   ```bash
   # Test Node.js app
   npm install
   npm start
   
   # Test Python parser
   pip install -r requirements.txt
   python parser_service.py
   ```

3. **Verify Environment Variables**
   - Check all required variables are set
   - Verify database connection details
   - Test database connection manually

## 🔄 Continuous Deployment

### GitHub Actions

The repository includes GitHub Actions workflows that:
- Run tests on multiple Node.js and Python versions
- Perform security audits
- Build the application
- Upload build artifacts

### Automatic Deployment

- Push to `main` branch triggers deployment
- Pull requests trigger tests but not deployment
- Failed tests prevent deployment

## 📊 Monitoring

### Render Dashboard
- Monitor application performance
- View logs and errors
- Check resource usage
- Set up alerts

### Health Checks
- Main app: `https://your-app.onrender.com/api/check-auth`
- Parser service: `https://your-parser.onrender.com/health`

## 🔒 Security

### Environment Variables
- Never commit `.env` files
- Use Render's secure environment variable storage
- Rotate secrets regularly

### Database Security
- Use strong passwords
- Limit database access
- Enable SSL connections
- Regular backups

## 📈 Scaling

### Render Free Tier Limits
- 750 hours/month for free tier
- Services sleep after 15 minutes of inactivity
- Cold start takes 30-60 seconds

### Upgrading
- Consider paid plans for production
- Enable auto-scaling
- Set up monitoring and alerts

## 🆘 Support

If you encounter issues:

1. Check the troubleshooting section
2. Review Render documentation
3. Check GitHub Issues
4. Contact support with logs and error details

---

**Note**: This deployment guide assumes you have basic knowledge of Git, GitHub, and cloud deployment platforms. For additional help, refer to the official documentation of each platform. 