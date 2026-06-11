// script.js
// ======================= API CONFIGURATION =======================
const API_KEY = "ce98445afa3470f6c5d338e31cb62c99";
const BASE_URL = "https://api.openweathermap.org/data/2.5/weather";
const UNITS = "metric";   // Celsius for perfect readability

// DOM elements
const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const weatherContainer = document.getElementById("weatherContainer");

// Helper: display loading state
function showLoading() {
  weatherContainer.innerHTML = `
    <div class="loading-state">
      <i class="fas fa-spinner fa-pulse" style="font-size: 2rem;"></i>
      <p>Fetching atmospheric intelligence...</p>
      <span style="font-size: 0.7rem;">loading live metrics</span>
    </div>
  `;
}

// Helper: display error message with custom text
function showError(message) {
  weatherContainer.innerHTML = `
    <div class="error-state">
      <i class="fas fa-exclamation-triangle"></i>
      <p style="font-weight: 600; margin-bottom: 0.4rem;">${message}</p>
      <span style="font-size: 0.75rem;">⚠️ Please check city name or try again</span>
    </div>
  `;
}

// format temperature (round to 1 decimal)
function formatTemp(temp) {
  return temp !== undefined ? temp.toFixed(1) : "—";
}

// main fetch & render function
async function fetchWeather(cityName) {
  if (!cityName || cityName.trim() === "") {
    showError("🌍 City cannot be empty. Type a valid city name.");
    return;
  }

  showLoading();

  // encode URI component for city with spaces / special chars
  const encodedCity = encodeURIComponent(cityName.trim());
  const url = `${BASE_URL}?q=${encodedCity}&appid=${API_KEY}&units=${UNITS}`;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000); // 12s timeout
    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (!response.ok) {
      if (response.status === 404) {
        throw new Error("City not found");
      } else if (response.status === 401) {
        throw new Error("Invalid API key");
      } else {
        throw new Error(`Server error (${response.status})`);
      }
    }

    const data = await response.json();
    renderWeatherData(data);
  } catch (err) {
    console.error("Weather fetch error:", err);
    if (err.name === "AbortError") {
      showError("🕒 Request timeout. Network slow? Try again.");
    } else if (err.message === "City not found") {
      showError(`"${cityName.trim()}" doesn't match any city. Check spelling.`);
    } else if (err.message === "Failed to fetch" || err.message.includes("NetworkError")) {
      showError("📡 Network issue. Check your connection.");
    } else {
      showError(`⚠️ ${err.message || "Unable to retrieve weather data."}`);
    }
  }
}

// Professional UI rendering with all required fields: feels_like, min temp, max temp, humidity
function renderWeatherData(data) {
  // destructure main weather object
  const { main, weather, name, sys, wind } = data;
  if (!main) {
    showError("Incomplete weather data received.");
    return;
  }

  // required values
  const feelsLike = main.feels_like;
  const tempMin = main.temp_min;
  const tempMax = main.temp_max;
  const humidity = main.humidity;
  const currentTemp = main.temp;

  // additional nice to have: weather condition & icon
  const weatherCondition = weather && weather[0] ? weather[0].description : "clear sky";
  const iconCode = weather && weather[0] ? weather[0].icon : "01d";
  const iconUrl = `https://openweathermap.org/img/wn/${iconCode}@2x.png`;
  const country = sys?.country || "N/A";

  // prepare formatted strings
  const feelsLikeFormatted = formatTemp(feelsLike);
  const minTempFormatted = formatTemp(tempMin);
  const maxTempFormatted = formatTemp(tempMax);
  const humidityFormatted = humidity !== undefined ? Math.round(humidity) : "—";
  const currentTempFormatted = formatTemp(currentTemp);

  // Build premium card with all required metrics
  const weatherHtml = `
    <div class="weather-card">
      <div class="location">
        <div class="city-country">
          <span class="city-name">${escapeHtml(name)}</span>
          <span class="country-code">${escapeHtml(country)}</span>
        </div>
        <div class="weather-condition">
          <img src="${iconUrl}" alt="${weatherCondition}" loading="lazy">
          <span class="condition-text">${capitalizeWords(weatherCondition)}</span>
        </div>
      </div>

      <div class="main-temp">
        <span class="temp-value">${currentTempFormatted}</span>
        <span class="temp-unit">°C</span>
      </div>

      <!-- metrics grid includes feels like, min/max combined card, humidity (professional layout) -->
      <div class="metrics-grid">
        <!-- FEELS LIKE card -->
        <div class="metric-card">
          <i class="fas fa-thermometer-half"></i>
          <div class="metric-label">FEELS LIKE</div>
          <div class="metric-value">${feelsLikeFormatted}°C</div>
          <div class="metric-sub">apparent temperature</div>
        </div>
        
        <!-- MIN / MAX combined in one card (elegant display) -->
        <div class="metric-card">
          <i class="fas fa-chart-line"></i>
          <div class="metric-label">MIN / MAX</div>
          <div class="metric-value">${minTempFormatted}° / ${maxTempFormatted}°C</div>
          <div class="metric-sub">daily range</div>
        </div>
        
        <!-- HUMIDITY card -->
        <div class="metric-card">
          <i class="fas fa-tint"></i>
          <div class="metric-label">HUMIDITY</div>
          <div class="metric-value">${humidityFormatted}%</div>
          <div class="metric-sub">relative humidity</div>
        </div>
      </div>

      <!-- additional subtle details: wind (optional adds pro look, not required but non-intrusive) -->
      <hr>
      <div style="display: flex; justify-content: space-between; margin-top: 0.9rem; font-size: 0.75rem; color: #B7DAF0;">
        <span><i class="fas fa-wind"></i> wind ${wind?.speed ? wind.speed.toFixed(1) : "—"} m/s</span>
        <span><i class="far fa-clock"></i> live update</span>
      </div>
    </div>
  `;

  weatherContainer.innerHTML = weatherHtml;
}

// small helper: capitalize each word in weather description
function capitalizeWords(str) {
  if (!str) return '';
  return str.split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
}

// simple XSS prevention
function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/[&<>]/g, function(m) {
    if (m === '&') return '&amp;';
    if (m === '<') return '&lt;';
    if (m === '>') return '&gt;';
    return m;
  }).replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, function(c) {
    return c;
  });
}

// event handlers: search on button click + enter key
function handleSearch() {
  const city = cityInput.value.trim();
  if (city === "") {
    showError("🏙️ Please enter a city name before searching.");
    return;
  }
  fetchWeather(city);
}

searchBtn.addEventListener("click", handleSearch);
cityInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    handleSearch();
  }
});

// optional: demo immediate interactive if user wants quick test - but we don't auto-call, 
// instead set a clean initial state that remains friendly
window.addEventListener("DOMContentLoaded", () => {
  // initial state already provided with static prompt
  // Add subtle placeholder for accessibility
  cityInput.focus();
});