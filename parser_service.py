
from flask import Flask, request, jsonify
from flask_cors import CORS
from job_parser import parse_job_details
from datetime import datetime
import json
import logging
import os

# Initialize Flask app and enable CORS
app = Flask(__name__)
CORS(app)  # Enable CORS for all routes

# Setup logging for better error tracking and debugging
logging.basicConfig(level=logging.DEBUG) # Changed to DEBUG
logger = logging.getLogger(__name__)

@app.route('/parse-job', methods=['POST'])
def parse_job():
    """
    Parse job details from a given URL.
    Expected input: {"link": "https://example.com/job"}
    Returns: Job details as JSON
    """
    try:
        data = request.get_json()

        # Check if link is provided in the request
        link = data.get('link')
        if not link:
            logger.error('No link provided in the request body')
            return jsonify({'error': 'No link provided'}), 400

        # Use the existing job parser to fetch job details
        job_info = parse_job_details(link)

        # Ensure datetime objects are serialized to strings
        if 'deadline' in job_info and isinstance(job_info['deadline'], datetime):
            job_info['deadline'] = job_info['deadline'].isoformat()

        return jsonify(job_info)

    except Exception as e:
        # Log the error for debugging
        logger.error(f"Error while parsing job details: {str(e)}", exc_info=True) # Added exc_info=True
        
        # Return a default error response
        return jsonify({
            'title': 'Unknown',
            'company': 'Unknown',
            'deadline': datetime.utcnow().isoformat(),
            'status': 'Unknown',
            'manual': True
        }), 500

@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({'status': 'healthy', 'service': 'job-parser'})

if __name__ == '__main__':
    # Get the port from environment variables or use 5000 as default
    port = int(os.environ.get('PORT', 5000))

    # Log service startup info
    logger.info(f"🔧 Job Parser Service Starting on http://localhost:{port}")

    # Run Flask app
    app.run(host='0.0.0.0', port=port, debug=False)
