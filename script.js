// WeatherPro - Advanced Weather Dashboard
// API Key: d3e41318b42ca471741d96c4c7346c6c

const API_KEY = "d3e41318b42ca471741d96c4c7346c6c";
const BASE_URL = "https://api.openweathermap.org/data/2.5";

// DOM Elements
const cityInput = document.getElementById("city-input");
const searchBtn = document.getElementById("search-btn");
const locationBtn = document.getElementById("location-btn");
const currentWeatherContent = document.getElementById(
  "current-weather-content"
);
const forecastContent = document.getElementById("forecast-content");
const insightsContent = document.getElementById("insights-content");

// Global variables
let map;
let currentLat = 51.505;
let currentLon = -0.09;
let currentCity = "London";

// Initialize the app
document.addEventListener("DOMContentLoaded", () => {
  initMap();
  setupEventListeners();
  // Load default city
  getWeatherData("London");
});

// Setup event listeners
function setupEventListeners() {
  searchBtn.addEventListener("click", () => {
    const city = cityInput.value.trim();
    if (city) {
      getWeatherData(city);
    }
  });

  cityInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
      const city = cityInput.value.trim();
      if (city) {
        getWeatherData(city);
      }
    }
  });

  locationBtn.addEventListener("click", getLocationWeather);
}

// Get weather data for a city
async function getWeatherData(city) {
  try {
    currentCity = city;

    // Show loading states
    showLoading();

    // Fetch current weather
    const currentWeather = await fetchCurrentWeather(city);

    // Fetch forecast
    const forecast = await fetchForecast(city);

    // Update UI
    updateCurrentWeather(currentWeather);
    updateForecast(forecast);
    updateInsights(currentWeather, forecast);

    // Update map
    updateMap(currentWeather.coord.lat, currentWeather.coord.lon);
  } catch (error) {
    console.error("Error fetching weather data:", error);
    showError("Failed to fetch weather data. Please try again.");
  }
}

// Fetch current weather
async function fetchCurrentWeather(city) {
  const response = await fetch(
    `${BASE_URL}/weather?q=${city}&appid=${API_KEY}&units=metric`
  );
  if (!response.ok) {
    throw new Error(`Weather API error: ${response.status}`);
  }
  return await response.json();
}

// Fetch 5-day forecast
async function fetchForecast(city) {
  const response = await fetch(
    `${BASE_URL}/forecast?q=${city}&appid=${API_KEY}&units=metric`
  );
  if (!response.ok) {
    throw new Error(`Forecast API error: ${response.status}`);
  }
  return await response.json();
}

// Update current weather display
function updateCurrentWeather(data) {
  const { main, weather, wind, sys, name } = data;

  currentWeatherContent.innerHTML = `
        <div class="weather-main">
            <img src="https://openweathermap.org/img/wn/${
              weather[0].icon
            }@2x.png" alt="${weather[0].description}" class="weather-icon">
            <div>
                <div class="temperature">${Math.round(main.temp)}°C</div>
                <div class="weather-description">${weather[0].description}</div>
                <div class="location">${name}, ${sys.country}</div>
            </div>
        </div>
        <div class="weather-details">
            <div class="detail-item">
                <h3>Feels Like</h3>
                <p>${Math.round(main.feels_like)}°C</p>
            </div>
            <div class="detail-item">
                <h3>Humidity</h3>
                <p>${main.humidity}%</p>
            </div>
            <div class="detail-item">
                <h3>Wind Speed</h3>
                <p>${wind.speed} m/s</p>
            </div>
            <div class="detail-item">
                <h3>Pressure</h3>
                <p>${main.pressure} hPa</p>
            </div>
            <div class="detail-item">
                <h3>Visibility</h3>
                <p>${(data.visibility / 1000).toFixed(1)} km</p>
            </div>
            <div class="detail-item">
                <h3>UV Index</h3>
                <p>N/A</p>
            </div>
        </div>
    `;
}

// Update forecast display
function updateForecast(data) {
  const dailyForecasts = {};

  // Group forecasts by date
  data.list.forEach((item) => {
    const date = new Date(item.dt * 1000).toDateString();
    if (!dailyForecasts[date]) {
      dailyForecasts[date] = [];
    }
    dailyForecasts[date].push(item);
  });

  // Take first 5 days
  const forecastDays = Object.keys(dailyForecasts).slice(0, 5);

  forecastContent.innerHTML = forecastDays
    .map((date) => {
      const dayData = dailyForecasts[date];
      const temps = dayData.map((d) => d.main.temp);
      const avgTemp = temps.reduce((a, b) => a + b) / temps.length;
      const weather = dayData[0].weather[0];

      return `
            <div class="forecast-day">
                <div class="forecast-date">${new Date(date).toLocaleDateString(
                  "en-US",
                  { weekday: "short", month: "short", day: "numeric" }
                )}</div>
                <img src="https://openweathermap.org/img/wn/${
                  weather.icon
                }.png" alt="${weather.description}" class="forecast-icon">
                <div class="forecast-temp">${Math.round(avgTemp)}°C</div>
                <div class="forecast-desc">${weather.description}</div>
            </div>
        `;
    })
    .join("");
}

// Initialize map
function initMap() {
  map = L.map("map").setView([currentLat, currentLon], 10);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "© OpenStreetMap contributors",
  }).addTo(map);

  // Add weather layer (free OpenWeatherMap layer)
  L.tileLayer(
    "https://tile.openweathermap.org/map/precipitation_new/{z}/{x}/{y}.png?appid=" +
      API_KEY,
    {
      attribution: "© OpenWeatherMap",
    }
  ).addTo(map);

  // Add marker for current location
  const marker = L.marker([currentLat, currentLon]).addTo(map);
  marker.bindPopup("Current Location").openPopup();
}

// Update map with new coordinates
function updateMap(lat, lon) {
  currentLat = lat;
  currentLon = lon;
  map.setView([lat, lon], 10);

  // Update marker
  map.eachLayer((layer) => {
    if (layer instanceof L.Marker) {
      map.removeLayer(layer);
    }
  });

  const marker = L.marker([lat, lon]).addTo(map);
  marker.bindPopup(`${currentCity}`).openPopup();
}

// Get weather by geolocation
function getLocationWeather() {
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const response = await fetch(
            `${BASE_URL}/weather?lat=${latitude}&lon=${longitude}&appid=${API_KEY}&units=metric`
          );
          const data = await response.json();
          getWeatherData(data.name);
        } catch (error) {
          console.error("Error getting location weather:", error);
          showError("Failed to get weather for your location.");
        }
      },
      (error) => {
        console.error("Geolocation error:", error);
        showError("Unable to get your location. Please enter a city manually.");
      }
    );
  } else {
    showError("Geolocation is not supported by this browser.");
  }
}

// Show loading state
function showLoading() {
  currentWeatherContent.innerHTML =
    '<div class="loading">Loading current weather...</div>';
  forecastContent.innerHTML = '<div class="loading">Loading forecast...</div>';
}

// Show error message
function showError(message) {
  currentWeatherContent.innerHTML = `<div style="color: red; text-align: center; padding: 20px;">${message}</div>`;
  forecastContent.innerHTML = "";
}

// Update insights and tips section
function updateInsights(currentWeather, forecast) {
  const { main, weather, wind } = currentWeather;
  const temp = main.temp;
  const humidity = main.humidity;
  const windSpeed = wind.speed;
  const condition = weather[0].main.toLowerCase();

  // Generate insights based on weather data
  const insights = generateWeatherInsights(
    temp,
    humidity,
    windSpeed,
    condition,
    forecast
  );

  insightsContent.innerHTML = `
    <div class="insights-grid">
      ${insights
        .map(
          (insight) => `
        <div class="insight-card">
          <div class="insight-icon">${insight.icon}</div>
          <div class="insight-content">
            <h3>${insight.title}</h3>
            <p>${insight.description}</p>
          </div>
        </div>
      `
        )
        .join("")}
    </div>
  `;
}

// Generate intelligent weather insights and tips
function generateWeatherInsights(
  temp,
  humidity,
  windSpeed,
  condition,
  forecast
) {
  const insights = [];

  // Temperature-based insights
  if (temp < 0) {
    insights.push({
      icon: "❄️",
      title: "Freezing Conditions",
      description:
        "Dress in multiple warm layers, wear insulated boots, and protect exposed skin from frostbite.",
    });
  } else if (temp < 10) {
    insights.push({
      icon: "🧥",
      title: "Cold Weather",
      description:
        "Wear warm coat, scarf, gloves, and hat. Consider thermal underwear for extended outdoor time.",
    });
  } else if (temp < 20) {
    insights.push({
      icon: "👕",
      title: "Mild Weather",
      description:
        "Light jacket or sweater recommended. Perfect for outdoor activities and walking.",
    });
  } else if (temp < 30) {
    insights.push({
      icon: "☀️",
      title: "Warm Weather",
      description:
        "Light clothing, stay hydrated, and use sunscreen. Great for outdoor sports and activities.",
    });
  } else {
    insights.push({
      icon: "🔥",
      title: "Hot Weather",
      description:
        "Wear light, breathable clothing, stay in shade during peak sun hours, and drink plenty of water.",
    });
  }

  // Humidity insights
  if (humidity > 80) {
    insights.push({
      icon: "💧",
      title: "High Humidity",
      description:
        "Feels warmer than actual temperature. Stay hydrated and avoid strenuous activities during peak humidity.",
    });
  } else if (humidity < 30) {
    insights.push({
      icon: "🏜️",
      title: "Low Humidity",
      description:
        "Dry air can cause skin irritation. Use moisturizer and stay hydrated to prevent dehydration.",
    });
  }

  // Wind insights
  if (windSpeed > 10) {
    insights.push({
      icon: "💨",
      title: "Windy Conditions",
      description:
        "Secure loose objects, be cautious when driving, and dress in layers to combat wind chill.",
    });
  }

  // Weather condition insights
  if (condition.includes("rain")) {
    insights.push({
      icon: "🌧️",
      title: "Rain Expected",
      description:
        "Carry an umbrella or raincoat. Check forecast for heavy rain periods and plan indoor alternatives.",
    });
  } else if (condition.includes("snow")) {
    insights.push({
      icon: "❄️",
      title: "Snow Conditions",
      description:
        "Drive cautiously, wear appropriate footwear, and allow extra time for travel due to potential delays.",
    });
  } else if (condition.includes("clear")) {
    insights.push({
      icon: "🌞",
      title: "Clear Skies",
      description:
        "Perfect weather for outdoor activities. Don't forget sunscreen and enjoy the sunshine!",
    });
  } else if (condition.includes("cloud")) {
    insights.push({
      icon: "☁️",
      title: "Cloudy Weather",
      description:
        "Comfortable for outdoor activities without intense sun. Good conditions for photography.",
    });
  }

  // Forecast-based insights
  if (forecast && forecast.list) {
    const tomorrow = forecast.list.find(
      (item) => new Date(item.dt * 1000).getDate() !== new Date().getDate()
    );

    if (tomorrow) {
      const tempDiff = tomorrow.main.temp - temp;
      if (Math.abs(tempDiff) > 5) {
        insights.push({
          icon: tempDiff > 0 ? "📈" : "📉",
          title: "Temperature Change Tomorrow",
          description: `Expect ${Math.abs(tempDiff).toFixed(1)}°C ${
            tempDiff > 0 ? "warmer" : "cooler"
          } conditions. Adjust clothing accordingly.`,
        });
      }
    }
  }

  // Health and activity tips
  if (temp > 25 && humidity > 60) {
    insights.push({
      icon: "🏃‍♂️",
      title: "Activity Tip",
      description:
        "High heat and humidity - consider indoor exercises or early morning outdoor activities.",
    });
  } else if (temp < 5) {
    insights.push({
      icon: "🏠",
      title: "Stay Warm",
      description:
        "Cold temperatures increase health risks. Limit time outdoors and monitor for frostbite symptoms.",
    });
  }

  // Return up to 4 most relevant insights
  return insights.slice(0, 4);
}

// Utility function to get weather icon URL
function getWeatherIcon(iconCode) {
  return `https://openweathermap.org/img/wn/${iconCode}@2x.png`;
}