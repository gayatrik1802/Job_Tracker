#!/bin/bash

# GitHub Setup Script for Job Tracker
# This script helps set up the repository for GitHub and Render deployment

echo "🚀 Setting up Job Tracker for GitHub and Render deployment..."

# Check if git is installed
if ! command -v git &> /dev/null; then
    echo "❌ Git is not installed. Please install Git first."
    exit 1
fi

# Check if we're in a git repository
if [ ! -d ".git" ]; then
    echo "📁 Initializing git repository..."
    git init
fi

# Add all files
echo "📦 Adding files to git..."
git add .

# Create initial commit
echo "💾 Creating initial commit..."
git commit -m "Initial commit: Job Tracker with HTML/CSS/Node.js/Express.js/Python architecture

- Removed EJS templating system
- Added static HTML files with client-side JavaScript
- Updated server to provide REST API endpoints
- Added Render deployment configuration
- Added GitHub Actions CI/CD pipeline
- Updated documentation for deployment"

# Check if remote is already set
if git remote get-url origin &> /dev/null; then
    echo "🔗 Remote origin already exists:"
    git remote get-url origin
    echo ""
    echo "To push to your repository:"
    echo "git push -u origin main"
else
    echo ""
    echo "🔗 To connect to your GitHub repository:"
    echo "1. Create a new repository on GitHub"
    echo "2. Run: git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git"
    echo "3. Run: git push -u origin main"
fi

echo ""
echo "✅ Setup complete!"
echo ""
echo "📋 Next steps:"
echo "1. Create a repository on GitHub"
echo "2. Add the remote origin"
echo "3. Push to GitHub"
echo "4. Deploy to Render using the render.yaml file"
echo ""
echo "📖 See DEPLOYMENT.md for detailed instructions" 