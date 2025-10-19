import os
from flask import Flask, render_template, request, jsonify
import requests

# It's a good practice to use environment variables for sensitive data like API keys.
# This line attempts to get the GOOGLE_API_KEY from your system's environment variables.
# If it's not found, it defaults to a placeholder string.
# IMPORTANT: Before running the app, you must set this environment variable in your terminal.
GOOGLE_API_KEY = "INSERT_YOUR_KEY_HERE"

# Initialize the Flask application
app = Flask(__name__)

@app.route('/')
def index():
    """
    This is the main route for your application.
    When a user navigates to the homepage (e.g., http://127.0.0.1:5000),
    Flask will render and serve the 'index.html' file from the 'templates' folder.
    """
    # We pass the API key to the template. This is necessary for the
    # Google Maps JavaScript script tag in the HTML itself.
    return render_template('index.html', api_key=GOOGLE_API_KEY)

@app.route('/api/directions')
def get_directions():
    """
    This is an API endpoint that the frontend JavaScript will call.
    It acts as a secure proxy to the Google Directions API.
    Keeping the main API call logic here prevents exposing your API key
    for web service calls on the client-side.
    """
    # Get the 'origin' and 'destination' query parameters from the URL.
    # Example: /api/directions?origin=Mumbai&destination=Delhi
    origin = request.args.get('origin')
    destination = request.args.get('destination')

    # Basic validation to ensure both parameters were provided.
    if not origin or not destination:
        # Return a JSON error message and a 400 Bad Request status code.
        return jsonify({"error": "Origin and destination parameters are required"}), 400

    # The base URL for the Google Directions API web service.
    url = "https://maps.googleapis.com/maps/api/directions/json"

    # A dictionary of parameters to send to the Google API.
    params = {
        "origin": origin,
        "destination": destination,
        "key": GOOGLE_API_KEY,
        "alternatives": "true",  # This is crucial for getting multiple route options.
        "departure_time": "now"  # Instructs Google to calculate duration based on current traffic.
    }

    try:
        # The 'requests' library makes the HTTP GET request to Google's server.
        response = requests.get(url, params=params)
        # This will raise an exception if the response status code is an error (4xx or 5xx).
        response.raise_for_status()
        # Parse the JSON response from Google into a Python dictionary.
        data = response.json()
        # Return the complete Google Directions data to our frontend.
        return jsonify(data)
    except requests.exceptions.RequestException as e:
        # Handle potential network errors (e.g., no internet connection).
        print(f"An error occurred: {e}")
        return jsonify({"error": "Failed to connect to the directions service."}), 500

# This is a standard Python construct. The code inside this block will only run
# when you execute this script directly (e.g., `python app.py`).
if __name__ == '__main__':
    # This starts the Flask development server.
    # debug=True enables auto-reloading when you save changes and provides detailed error pages.
    # port=5000 specifies the port to run on.
    app.run(debug=True, port=5000)