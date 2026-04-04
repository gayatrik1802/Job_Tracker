#!/bin/bash

# AWS EC2 Deployment Script for Job Tracker
echo "🚀 Starting Job Tracker deployment..."

# Update system
echo "📦 Updating system packages..."
sudo apt update && sudo apt upgrade -y

# Install Node.js 18.x
echo "📦 Installing Node.js..."
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install Python and pip
echo "🐍 Installing Python..."
sudo apt install -y python3 python3-pip python3-venv

# Install Nginx
echo "🌐 Installing Nginx..."
sudo apt install -y nginx

# Install PM2 globally
echo "⚙️ Installing PM2..."
sudo npm install -g pm2

# Create logs directory
echo "📁 Creating logs directory..."
mkdir -p logs

# Install Node.js dependencies
echo "📦 Installing Node.js dependencies..."
npm install --production

# Install Python dependencies
echo "🐍 Installing Python dependencies..."
pip3 install -r requirements.txt

# Create uploads directory if it doesn't exist
echo "📁 Creating uploads directory..."
mkdir -p uploads

# Set proper permissions
echo "🔐 Setting permissions..."
sudo chown -R ubuntu:ubuntu /home/ubuntu/job-tracker
chmod +x deploy.sh

echo "✅ Dependencies installed successfully!"
echo ""
echo "Next steps:"
echo "1. Update your .env file with production settings"
echo "2. Configure Nginx: sudo cp nginx.conf /etc/nginx/sites-available/job-tracker"
echo "3. Enable site: sudo ln -s /etc/nginx/sites-available/job-tracker /etc/nginx/sites-enabled/"
echo "4. Remove default site: sudo rm /etc/nginx/sites-enabled/default"
echo "5. Test Nginx: sudo nginx -t"
echo "6. Restart Nginx: sudo systemctl restart nginx"
echo "7. Start applications: pm2 start ecosystem.config.js"
echo "8. Save PM2 config: pm2 save && pm2 startup"