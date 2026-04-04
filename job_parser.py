import requests
from bs4 import BeautifulSoup
from datetime import datetime, timedelta
from urllib.parse import urlparse
import logging

logger = logging.getLogger(__name__)

# Common headers to reduce bot blocking
HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/114.0.0.0 Safari/537.36"
    ),
    "Accept-Language": "en-US,en;q=0.9",
}


def parse_internshala(link: str):
    """Parse job details from Internshala job post"""
    try:
        response = requests.get(link, headers=HEADERS, timeout=10)
        response.raise_for_status()

        if not response.content:
            logger.warning(f"Internshala link {link} returned 200 OK but with empty content. Full text: {response.text[:1000]}...")
            return {"manual": True, "error": "Received empty content from Internshala."}

        soup = BeautifulSoup(response.content, "html.parser")

        # ---------- Title ----------
        title = None
        possible_titles = [
            soup.find("h1", class_="detail_view_header"), # Primary selector
            soup.find("h1"), # Fallback
            soup.find("div", class_="profile_on_detail_page"),
            soup.find("div", {"id": "job-title"}),
        ]
        for t in possible_titles:
            if t and t.get_text(strip=True):
                title = t.get_text(strip=True)
                break
        if not title:
            title = "Unknown"

        # ---------- Company ----------
        company = None
        possible_companies = [
            soup.find("a", class_="link_display_like_text"), # Primary selector
            soup.find("div", class_="company_name"), # Fallback
            soup.find("div", {"id": "company-name"}),
        ]
        for c in possible_companies:
            if c and c.get_text(strip=True):
                company = c.get_text(strip=True)
                break
        if not company:
            company = "Unknown"

        # ---------- Deadline ----------
        deadline = None
        items = (
            soup.find_all("div", class_="other_detail_item")
            or soup.find_all("div", class_="status_container")
            or []
        )
        for item in items:
            heading = item.find("div", class_="item_heading")
            body = item.find("div", class_="item_body")
            if heading and "apply by" in heading.get_text(strip=True).lower():
                date_str = body.get_text(strip=True)
                cleaned_date = (
                    date_str.replace("’", "")
                    .replace("‘", "")
                    .replace("'", "")
                    .strip()
                )
                for fmt in (
                    "%d %b %y",
                    "%d %b %Y",
                    "%d %B %Y",
                    "%Y-%m-%d",  # Add ISO format for robustness
                    "%d %m %Y",  # Add another common format
                ):
                    try:
                        deadline = datetime.strptime(cleaned_date, fmt)
                        break
                    except ValueError:
                        continue
        if not deadline:
            deadline = datetime.utcnow() + timedelta(days=14)

        # ---------- Status ----------
        status = "Open" if datetime.utcnow() <= deadline else "Closed"

        return {
            "title": title,
            "company": company,
            "deadline": deadline,
            "status": status,
        }

    except requests.exceptions.RequestException as e:
        logger.error(f"Network or HTTP error while fetching {link}: {e}", exc_info=True)
        return {"manual": True, "error": "Network error fetching job link"}
    except Exception as e:
        # Capture small HTML snippet for debugging
        snippet = response.text[:500] if "response" in locals() else "No response HTML for debugging."
        logger.error(
            f"Error parsing Internshala link: {e}\nHTML snippet: {snippet}",
            exc_info=True,
        )
        return {
            "title": "Unknown",
            "company": "Unknown",
            "deadline": datetime.utcnow() + timedelta(days=14),
            "status": "Unknown",
            "manual": True,
            "error": "Error parsing job details automatically.",
        }


def parse_naukri(link: str):
    """Parse job details from Naukri.com job post"""
    try:
        response = requests.get(link, headers=HEADERS, timeout=10)
        response.raise_for_status()
        soup = BeautifulSoup(response.content, "html.parser")

        # ---------- Title ----------
        title = None
        possible_titles = [
            soup.select_one("h1.jd-header-title"),
            soup.select_one("h1.job-title"),
            soup.select_one("h1[itemprop=\"title\"]"), # New selector: itemprop title
            soup.select_one("h2.job-title"), # New selector: common for some layouts
            soup.select_one("div.job-details-header__job-title"), # New selector: common Naukri structure
            soup.select_one("h1"), # Generic h1 as a last resort
            soup.select_one("div.profile_on_detail_page h2"), 
            soup.select_one("div#job-title"),
        ]
        for t in possible_titles:
            if t and t.get_text(strip=True):
                title = t.get_text(strip=True)
                break
        if not title:
            title = "Unknown"
        logger.debug(f"Parsed Naukri Title: {title}") # Changed print to logger.debug

        # ---------- Company ----------
        company = None
        possible_companies = [
            soup.select_one("a.pad-rt-8"),
            soup.select_one("a.pad-rt-zr"),
            soup.select_one("div.job-details-info__company-name a"),
            soup.select_one("a.vjs-ext-link"),
            soup.select_one("a.cmp-name"), # New selector: common company link
            soup.select_one("span.comp-name-text"), # New selector: company name as span
            soup.select_one("div.job-details-header__company-name a"), # New selector: common Naukri structure
            soup.select_one("div.company_name"),
            soup.select_one("div#company-name"),
        ]
        for c in possible_companies:
            if c and c.get_text(strip=True):
                company = c.get_text(strip=True)
                break
        if not company:
            company = "Unknown"
        logger.debug(f"Parsed Naukri Company: {company}") # Changed print to logger.debug

        # ---------- Deadline ----------
        deadline = None
        # Look for 'posted on' or 'application deadline' cues
        deadline_elements = soup.find_all(lambda tag: tag.name in ['span', 'div', 'p'] and 
                                           any(text in tag.get_text(strip=True).lower() for text in ['apply by', 'posted on', 'date posted']))
        
        for elem in deadline_elements:
            text = elem.get_text(strip=True).lower()
            if 'apply by' in text:
                # Attempt to extract date directly from the element text after 'apply by'
                date_str_start = text.find('apply by') + len('apply by')
                date_str = text[date_str_start:].strip()
                # Try various date formats for parsing
                for fmt in (
                    "%d %b %Y", "%d %B %Y", "%d-%m-%Y", "%Y-%m-%d", 
                    "%d %b %y", "%d %m %Y"
                ):
                    try:
                        deadline = datetime.strptime(date_str, fmt)
                        logger.debug(f"Found deadline from 'apply by': {deadline}")
                        break
                    except ValueError:
                        continue
                if deadline: break
            elif 'posted on' in text or 'date posted' in text:
                # If 'posted on' is found, try to find a date next to it
                date_str_start = max(text.find('posted on'), text.find('date posted')) + len('date posted') if 'date posted' in text else text.find('posted on') + len('posted on')
                date_str = text[date_str_start:].strip()
                for fmt in (
                    "%d %b %Y", "%d %B %Y", "%d-%m-%Y", "%Y-%m-%d", 
                    "%d %b %y", "%d %m %Y"
                ):
                    try:
                        posted_date = datetime.strptime(date_str, fmt)
                        # Estimate deadline: 14 days from posted date
                        deadline = posted_date + timedelta(days=14)
                        logger.debug(f"Estimated deadline from 'posted on': {deadline}")
                        break
                    except ValueError:
                        continue
                if deadline: break

        if not deadline:
            deadline = datetime.utcnow() + timedelta(days=14)
            logger.debug(f"Default deadline applied: {deadline}")
        logger.debug(f"Parsed Naukri Deadline: {deadline}") # Changed print to logger.debug

        # ---------- Status ----------
        status = "Open" if datetime.utcnow() <= deadline else "Closed"

        # ---------- Required Skills ----------
        required_skills = []
        # Common selectors for skill sections
        skill_sections = soup.select("div.key-skills, div.job-description li, div.job-description span.skill, ul.listing-details-ul li")
        for section in skill_sections:
            skills_text = section.get_text(separator=",", strip=True)
            # Split by common delimiters and clean up
            for skill in skills_text.split(','):
                clean_skill = skill.strip().title() # Title case for consistency
                if clean_skill and clean_skill not in required_skills:
                    required_skills.append(clean_skill)
        
        # Fallback: search general text for keywords (less precise but can catch some)
        if not required_skills:
            job_description = soup.select_one("div.job-description")
            if job_description:
                text = job_description.get_text(strip=True).lower()
                keywords = ["python", "java", "sql", "react", "frontend", "backend", "data scientist", "data analyst", "javascript", "typescript", "aws", "azure", "devops"]
                for keyword in keywords:
                    if keyword in text and keyword.title() not in required_skills:
                        required_skills.append(keyword.title())
        
        logger.debug(f"Parsed Naukri Skills: {required_skills}")

        return {
            "title": title,
            "company": company,
            "deadline": deadline,
            "status": status,
            "required_skills": required_skills, # Return extracted skills
        }
    except requests.exceptions.RequestException as e:
        logger.error(f"Network or HTTP error while fetching Naukri link: {e}", exc_info=True)
        return {"manual": True, "error": "Network error fetching job link"}
    except Exception as e:
        snippet = response.text if "response" in locals() else "No response HTML for debugging."
        logger.error(
            f"Error parsing Naukri link: {e}\nHTML content: {snippet}", # Changed to HTML content
            exc_info=True,
        )
        return {
            "title": "Unknown",
            "company": "Unknown",
            "deadline": datetime.utcnow() + timedelta(days=14),
            "status": "Unknown",
            "manual": True,
            "error": "Error parsing job details automatically.",
        }


def parse_upwork(link: str):
    """Parse job details from Upwork.com job post"""
    try:
        response = requests.get(link, headers=HEADERS, timeout=10)
        response.raise_for_status()
        soup = BeautifulSoup(response.content, "html.parser")

        # Title
        title_tag = soup.find('h1', class_='job-details-title') or soup.find('h2', class_='job-title')
        title = title_tag.get_text(strip=True) if title_tag else "Unknown"

        # Company (Upwork jobs often don't have a company name in the same way)
        # For now, setting to 'Upwork Client' or 'Unknown'
        company = "Upwork Client"

        # Deadline (Upwork usually doesn't have explicit deadlines, estimate 14 days)
        deadline = datetime.utcnow() + timedelta(days=14)

        status = "Open" if datetime.utcnow() <= deadline else "Closed"

        return {
            "title": title,
            "company": company,
            "deadline": deadline,
            "status": status,
        }
    except requests.exceptions.RequestException as e:
        logger.error(f"Network or HTTP error while fetching Upwork link: {e}", exc_info=True)
        return {"manual": True, "error": "Network error fetching job link"}
    except Exception as e:
        snippet = response.text[:500] if "response" in locals() else "No response HTML for debugging."
        logger.error(
            f"Error parsing Upwork link: {e}\nHTML snippet: {snippet}",
            exc_info=True,
        )
        return {
            "title": "Unknown",
            "company": "Unknown",
            "deadline": datetime.utcnow() + timedelta(days=14),
            "status": "Unknown",
            "manual": True,
            "error": "Error parsing job details automatically.",
        }


def parse_job_details(link: str):
    """Router: decide which parser to use based on domain"""
    print(f"Routing link: {link}") # Debugging print
    domain = urlparse(link).netloc.lower()
    print(f"Parsed domain: {domain}") # Debugging print
    if "internshala.com" in domain:
        return parse_internshala(link)
    elif "naukri.com" in domain:
        return parse_naukri(link)
    elif "upwork.com" in domain:
        return parse_upwork(link)
    else:
        # Other platforms like LinkedIn, Naukri, etc. → Manual entry
        return {"manual": True}
