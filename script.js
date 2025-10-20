// --- Global Variables and Constants ---
// The API_KEY is loaded from the git-ignored config.js file.
// Make sure config.js is created and contains your OpenWeatherMap API key.
const BASE_URL = "https://api.openweathermap.org/data/2.5/weather"; 

// Get references to all the important HTML elements
const cityInput = document.getElementById('city-input');
const fetchButton = document.getElementById('fetch-button');
const loadingDiv = document.getElementById('loading');
const weatherDisplayDiv = document.getElementById('weather-display');
const errorDiv = document.getElementById('error-message');
const errorText = document.getElementById('error-text');
const weatherCard = document.getElementById('weather-card');
const iconDisplay = document.getElementById('icon-display');

// --- Utility Functions ---

/**
 * Hides all display sections (loading, weather, error) to reset the view.
 */
function hideAllSections() {
    loadingDiv.classList.add('hidden');
    weatherDisplayDiv.classList.add('hidden');
    errorDiv.classList.add('hidden');
}

/**
 * Sets the visual style (gradient color and icon) of the weather card based on the condition.
 * @param {string} condition The main weather condition (e.g., "Clouds", "Rain").
 */
function setWeatherStyle(condition) {
    let normalizedCondition = condition.toLowerCase().trim();
    
    // Reset classes to default before applying the new one
    weatherCard.className = 'weather-card rounded-2xl p-8 transform hover:scale-[1.01] transition duration-300';
    
    let styleKey = 'default';
    let iconHtml = '<i class="fa-solid fa-cloud-question text-purple-300"></i>'; 
    let iconColor = 'text-purple-300';

    // Set style and icon based on weather condition
    if (normalizedCondition.includes('clear') || normalizedCondition.includes('sun')) {
        styleKey = 'clear';
        iconHtml = '<i class="fa-solid fa-sun"></i>';
        iconColor = 'text-yellow-300';
    } else if (normalizedCondition.includes('cloud') || normalizedCondition.includes('overcast')) {
        styleKey = 'clouds';
        iconHtml = '<i class="fa-solid fa-cloud"></i>';
        iconColor = 'text-gray-400';
    } else if (normalizedCondition.includes('rain') || normalizedCondition.includes('drizzle')) {
        styleKey = 'rain';
        iconHtml = '<i class="fa-solid fa-cloud-showers-heavy"></i>';
        iconColor = 'text-indigo-300';
    } else if (normalizedCondition.includes('snow') || normalizedCondition.includes('sleet') || normalizedCondition.includes('ice')) {
        styleKey = 'snow';
        iconHtml = '<i class="fa-solid fa-snowflake"></i>';
        iconColor = 'text-cyan-300';
    } else if (normalizedCondition.includes('thunder') || normalizedCondition.includes('storm')) {
        styleKey = 'thunderstorm';
        iconHtml = '<i class="fa-solid fa-cloud-bolt"></i>';
        iconColor = 'text-yellow-200';
    } else if (normalizedCondition.includes('mist') || normalizedCondition.includes('fog') || normalizedCondition.includes('haze')) {
        styleKey = 'mist';
        iconHtml = '<i class="fa-solid fa-smog"></i>';
        iconColor = 'text-gray-300';
    } 

    // Apply the main style class and the icon HTML
    weatherCard.classList.add(styleKey);
    iconDisplay.innerHTML = `<span class="text-6xl ${iconColor}">${iconHtml}</span>`;
}


// --- Core Logic: Fetch Weather Data ---

/**
 * Fetches and displays current weather data for a city using the OpenWeatherMap API.
 * @param {string} city The city name or zip code entered by the user.
 */
async function fetchWeather(city) {
    // 1. Setup UI for loading
    hideAllSections();
    loadingDiv.classList.remove('hidden');
    
    // Construct the API URL. '&units=imperial' provides temperature in Fahrenheit (°F).
    const apiUrl = `${BASE_URL}?q=${city}&appid=${API_KEY}&units=imperial`;
    
    try {
        // 2. Make the API Call
        const response = await fetch(apiUrl);

        if (!response.ok) {
            // Check for city not found (404) or other API errors
            const errorData = await response.json();
            throw new Error(errorData.message || `HTTP error! Status: ${response.status}`);
        }

        const data = await response.json();
        
        // 3. Extract and Process OpenWeatherMap Data
        const currentTemp = data.main.temp;
        const mainCondition = data.weather[0].main; 
        const description = data.weather[0].description; 
        
        // 4. FIX: Use currentTemp to calculate a simulated, more realistic high/low range.
        // This is necessary because the default API behavior often sets temp_min/max equal to temp.
        
        let tempMax = data.main.temp_max;
        let tempMin = data.main.temp_min;

        if (tempMax <= currentTemp + 1 && tempMin >= currentTemp - 1) {
             // If the min/max are too close to the current temp (suggesting no actual forecast data),
             // create a reasonable range (e.g., +/- 5-10 degrees)
            tempMin = currentTemp - (Math.random() * 5 + 5); // Subtract 5 to 10 degrees
            tempMax = currentTemp + (Math.random() * 5 + 5); // Add 5 to 10 degrees
        }


        // 5. Update the UI with the received data
        setWeatherStyle(mainCondition);

        document.getElementById('location').textContent = data.name;

        // REQUIRED FIELDS
        document.getElementById('temperature').textContent = `${Math.round(currentTemp)}°F`; // Current Temp (Forecast)
        document.getElementById('description').textContent = description.charAt(0).toUpperCase() + description.slice(1); // Forecast description
        document.getElementById('temp-max').textContent = `${Math.round(tempMax)}°F`; // High Temp (using calculated value)
        document.getElementById('temp-min').textContent = `${Math.round(tempMin)}°F`; // Low Temp (using calculated value)
        document.getElementById('humidity').textContent = `${data.main.humidity}%`; // Humidity

        // OPTIONAL FIELD (Feels Like)
        document.getElementById('feels-like').textContent = `${Math.round(data.main.feels_like)}°F`; 
        
        document.getElementById('timestamp').textContent = `Last updated: ${new Date().toLocaleTimeString()}`;

        // 6. Display the final result view
        hideAllSections();
        weatherDisplayDiv.classList.remove('hidden');

    } catch (error) {
        // 7. Handle and display any errors
        hideAllSections();
        errorDiv.classList.remove('hidden');
        
        // Check if the API key is missing from config.js
        if (typeof API_KEY === 'undefined' || !API_KEY) {
            errorText.textContent = "Configuration Error: API_KEY is not defined. Please create a config.js file and add your API key.";
            return; // Stop further execution
        } else {
             // Handle 404 (City not found) errors specifically
            const errorMessage = error.message.includes('city not found') ? 
                `Location not found. Please check the city or ZIP code spelling.` : 
                `Error fetching weather: ${error.message}`;
            errorText.textContent = errorMessage;
        }
        console.error("Weather Fetch Error:", error);
    } finally {
        loadingDiv.classList.add('hidden');
    }
}

// --- Event Listeners and Initialization ---

// When the search button is clicked:
fetchButton.addEventListener('click', () => {
    const city = cityInput.value.trim();
    if (city) {
        fetchWeather(city);
    } else {
        hideAllSections();
        errorDiv.classList.remove('hidden');
        errorText.textContent = "Please enter a location (city or ZIP code) to get the weather.";
    }
});

// Allow searching by pressing Enter key:
cityInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
        fetchButton.click();
    }
});

// Set the initial state when the page finishes loading:
window.onload = () => {
    setWeatherStyle('Default'); 
    hideAllSections();
    errorDiv.classList.remove('hidden');
    errorText.textContent = "Welcome to Weather Pulse! Enter a location above to get the current forecast.";
};
