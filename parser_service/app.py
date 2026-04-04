from flask import Flask, request, jsonify
from flask_cors import CORS
import requests
from bs4 import BeautifulSoup
import re
from datetime import datetime, timedelta
import os
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
CORS(app)

@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({"status": "healthy", "service": "job-parser"}), 200

@app.route('/parse-job', methods=['POST'])
def parse_job():
    try:
        data = request.get_json()
        job_url = data.get('link')
        
        if not job_url:
            return jsonify({"error": "No job URL provided"}), 400
        
        # Check if it's a Naukri.com link (requires manual entry)
        if 'naukri.com' in job_url:
            return jsonify({
                "manual": True,
                "message": "Naukri.com links require manual entry due to anti-scraping measures"
            }), 200
        
        # Parse the job based on the URL
        job_info = parse_job_from_url(job_url)
        
        if job_info:
            return jsonify(job_info), 200
        else:
            return jsonify({
                "manual": True,
                "message": "Could not parse job details automatically"
            }), 200
            
    except Exception as e:
        print(f"Error parsing job: {str(e)}")
        return jsonify({
            "manual": True,
            "message": "Error occurred while parsing job details"
        }), 200

def parse_job_from_url(url):
    """Parse job information from various job sites"""
    try:
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        }
        
        response = requests.get(url, headers=headers, timeout=10)
        response.raise_for_status()
        
        soup = BeautifulSoup(response.content, 'html.parser')
        
        # Initialize job info
        job_info = {
            "title": "Job Position",
            "company": "Company Name",
            "deadline": None,
            "status": "Open",
            "required_skills": []
        }
        
        # Parse based on domain
        if 'internshala.com' in url:
            job_info = parse_internshala(soup, job_info)
        elif 'linkedin.com' in url:
            job_info = parse_linkedin(soup, job_info)
        elif 'indeed.com' in url:
            job_info = parse_indeed(soup, job_info)
        else:
            # Generic parsing
            job_info = parse_generic(soup, job_info)
        
        return job_info
        
    except Exception as e:
        print(f"Error parsing URL {url}: {str(e)}")
        return None

def parse_internshala(soup, job_info):
    """Parse Internshala job postings"""
    try:
        # Title
        title_elem = soup.find('h1', class_='heading_4_5') or soup.find('h1')
        if title_elem:
            job_info["title"] = title_elem.get_text(strip=True)
        
        # Company
        company_elem = soup.find('a', class_='link_display_like_text') or soup.find('div', class_='company_name')
        if company_elem:
            job_info["company"] = company_elem.get_text(strip=True)
        
        # Deadline
        deadline_elem = soup.find('div', string=re.compile(r'Apply by', re.I))
        if deadline_elem:
            deadline_text = deadline_elem.get_text()
            job_info["deadline"] = extract_deadline(deadline_text)
        
        # Skills
        skills_section = soup.find('div', class_='skills_required') or soup.find('div', string=re.compile(r'Skills', re.I))
        if skills_section:
            skills = extract_skills_from_text(skills_section.get_text())
            job_info["required_skills"] = skills
            
    except Exception as e:
        print(f"Error parsing Internshala: {str(e)}")
    
    return job_info

def parse_linkedin(soup, job_info):
    """Parse LinkedIn job postings"""
    try:
        # Title
        title_elem = soup.find('h1', class_='top-card-layout__title') or soup.find('h1')
        if title_elem:
            job_info["title"] = title_elem.get_text(strip=True)
        
        # Company
        company_elem = soup.find('a', class_='topcard__org-name-link') or soup.find('span', class_='topcard__flavor')
        if company_elem:
            job_info["company"] = company_elem.get_text(strip=True)
        
        # Skills from job description
        description = soup.find('div', class_='description__text') or soup.find('div', class_='show-more-less-html__markup')
        if description:
            skills = extract_skills_from_text(description.get_text())
            job_info["required_skills"] = skills
            
    except Exception as e:
        print(f"Error parsing LinkedIn: {str(e)}")
    
    return job_info

def parse_indeed(soup, job_info):
    """Parse Indeed job postings"""
    try:
        # Title
        title_elem = soup.find('h1', class_='jobsearch-JobInfoHeader-title') or soup.find('h1')
        if title_elem:
            job_info["title"] = title_elem.get_text(strip=True)
        
        # Company
        company_elem = soup.find('div', class_='icl-u-lg-mr--sm') or soup.find('span', class_='company')
        if company_elem:
            job_info["company"] = company_elem.get_text(strip=True)
        
        # Skills from job description
        description = soup.find('div', class_='jobsearch-jobDescriptionText') or soup.find('div', id='jobDescriptionText')
        if description:
            skills = extract_skills_from_text(description.get_text())
            job_info["required_skills"] = skills
            
    except Exception as e:
        print(f"Error parsing Indeed: {str(e)}")
    
    return job_info

def parse_generic(soup, job_info):
    """Generic parsing for unknown sites"""
    try:
        # Try to find title in common elements
        title_elem = soup.find('h1') or soup.find('title')
        if title_elem:
            job_info["title"] = title_elem.get_text(strip=True)[:100]  # Limit length
        
        # Try to extract skills from page content
        page_text = soup.get_text()
        skills = extract_skills_from_text(page_text)
        job_info["required_skills"] = skills[:10]  # Limit to 10 skills
        
    except Exception as e:
        print(f"Error in generic parsing: {str(e)}")
    
    return job_info

def extract_deadline(text):
    """Extract deadline from text"""
    try:
        # Look for date patterns
        date_patterns = [
            r'(\d{1,2}[/-]\d{1,2}[/-]\d{4})',
            r'(\d{4}[/-]\d{1,2}[/-]\d{1,2})',
            r'(\d{1,2}\s+\w+\s+\d{4})'
        ]
        
        for pattern in date_patterns:
            match = re.search(pattern, text)
            if match:
                date_str = match.group(1)
                # Try to parse the date
                try:
                    # Handle different formats
                    for fmt in ['%d/%m/%Y', '%m/%d/%Y', '%Y/%m/%d', '%d-%m-%Y', '%Y-%m-%d']:
                        try:
                            parsed_date = datetime.strptime(date_str, fmt)
                            return parsed_date.strftime('%Y-%m-%d')
                        except ValueError:
                            continue
                except:
                    pass
        
        # If no specific date found, set deadline to 30 days from now
        future_date = datetime.now() + timedelta(days=30)
        return future_date.strftime('%Y-%m-%d')
        
    except Exception as e:
        print(f"Error extracting deadline: {str(e)}")
        return None

def extract_skills_from_text(text):
    """Extract programming/technical skills from text"""
    # Common technical skills to look for
    skill_keywords = [
        'Python', 'JavaScript', 'Java', 'C++', 'C#', 'PHP', 'Ruby', 'Go', 'Rust', 'Swift',
        'React', 'Angular', 'Vue', 'Node.js', 'Express', 'Django', 'Flask', 'Spring',
        'HTML', 'CSS', 'SQL', 'MongoDB', 'PostgreSQL', 'MySQL', 'Redis',
        'AWS', 'Azure', 'GCP', 'Docker', 'Kubernetes', 'Git', 'Jenkins',
        'Machine Learning', 'Data Science', 'AI', 'Deep Learning',
        'REST API', 'GraphQL', 'Microservices', 'DevOps', 'CI/CD',
        'Agile', 'Scrum', 'Project Management', 'Communication'
    ]
    
    found_skills = []
    text_lower = text.lower()
    
    for skill in skill_keywords:
        if skill.lower() in text_lower:
            found_skills.append(skill)
    
    return found_skills[:8]  # Return max 8 skills

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)