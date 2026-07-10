const cityInput = document.getElementById('cityInput');
const searchButton = document.getElementById('searchButton');
const statusMessage = document.getElementById('statusMessage');
const cityName = document.getElementById('cityName');
const dateText = document.getElementById('dateText');
const temperature = document.getElementById('temperature');
const weatherIcon = document.getElementById('weatherIcon');
const weatherDescription = document.getElementById('weatherDescription');
const feelsLike = document.getElementById('feelsLike');
const humidity = document.getElementById('humidity');
const wind = document.getElementById('wind');
const pressure = document.getElementById('pressure');
const forecastCards = document.getElementById('forecastCards');
const lastUpdated = document.getElementById('lastUpdated');
const aiInsight = document.getElementById('aiInsight');
const aiAction = document.getElementById('aiAction');

const WEATHER_CODES = {
  0: { label: 'Clear sky', icon: '☀️' },
  1: { label: 'Mostly clear', icon: '🌤️' },
  2: { label: 'Partly cloudy', icon: '⛅' },
  3: { label: 'Overcast', icon: '☁️' },
  45: { label: 'Fog', icon: '🌫️' },
  48: { label: 'Rime fog', icon: '🌫️' },
  51: { label: 'Light drizzle', icon: '🌦️' },
  53: { label: 'Moderate drizzle', icon: '🌦️' },
  55: { label: 'Dense drizzle', icon: '🌧️' },
  61: { label: 'Light rain', icon: '🌧️' },
  63: { label: 'Moderate rain', icon: '🌧️' },
  65: { label: 'Heavy rain', icon: '⛈️' },
  71: { label: 'Light snow', icon: '🌨️' },
  73: { label: 'Moderate snow', icon: '🌨️' },
  75: { label: 'Heavy snow', icon: '❄️' },
  95: { label: 'Thunderstorm', icon: '⛈️' },
  96: { label: 'Thunderstorm with hail', icon: '⛈️' },
  99: { label: 'Thunderstorm with hail', icon: '⛈️' }
};

let currentQuery = 'London';
let map;
let marker;

function initializeMap() {
  if (typeof L === 'undefined') {
    return;
  }

  map = L.map('weatherMap').setView([51.5072, -0.1276], 4);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);

  map.on('click', async (event) => {
    try {
      const lat = event.latlng.lat;
      const lon = event.latlng.lng;
      const reverseRes = await fetch(`https://geocoding-api.open-meteo.com/v1/reverse?latitude=${lat}&longitude=${lon}&language=en&format=json`);
      const reverseData = await reverseRes.json();
      const place = reverseData.results?.[0];
      if (!place?.name) {
        throw new Error('Unable to resolve that place.');
      }
      await fetchWeather(place.name);
    } catch (error) {
      statusMessage.textContent = error.message;
    }
  });
}

function renderAIInsight(current, daily) {
  const temp = current.temperature_2m;
  const humidity = current.relative_humidity_2m;
  const precipitation = current.precipitation;
  const maxTemp = Math.round(daily.temperature_2m_max[0]);

  let insight = 'Conditions look steady and pleasant for outdoor plans.';
  let action = 'Carry sunglasses and enjoy the day.';

  if (temp >= 30) {
    insight = 'Heat is rising, so hydration and shade will matter most today.';
    action = 'Drink water often and avoid long sun exposure.';
  } else if (temp <= 5) {
    insight = 'Cold conditions are dominant, so warmth is a priority.';
    action = 'Wear layers and keep a jacket handy.';
  } else if (precipitation > 1) {
    insight = 'Rain is likely, so the day may feel wetter than usual.';
    action = 'Pack an umbrella and keep a light waterproof layer.';
  } else if (humidity > 75) {
    insight = 'Humidity is high, which can make the air feel heavier.';
    action = 'Choose breathable clothing and stay refreshed.';
  } else if (maxTemp >= 24) {
    insight = 'The forecast is warm and comfortable for most activities.';
    action = 'This is a great time for a walk or a weekend outing.';
  }

  aiInsight.textContent = insight;
  aiAction.textContent = action;
}

async function fetchWeather(query) {
  statusMessage.textContent = 'Fetching live weather data...';

  const geoRes = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=en&format=json`);
  const geoData = await geoRes.json();

  if (!geoData.results?.length) {
    throw new Error('City not found. Try another location.');
  }

  const place = geoData.results[0];
  const weatherRes = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,showers,snowfall,weather_code,wind_speed_10m,wind_direction_10m,pressure_msl&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max&timezone=auto`
  );
  const weatherData = await weatherRes.json();

  if (!weatherData.current) {
    throw new Error('Weather data could not be loaded.');
  }

  renderWeather(place, weatherData);
  currentQuery = query;
}

function renderWeather(place, data) {
  const current = data.current;
  const daily = data.daily;
  const weatherMeta = WEATHER_CODES[current.weather_code] || { label: 'Unknown', icon: '🌈' };

  cityName.textContent = `${place.name}${place.country ? `, ${place.country}` : ''}`;
  dateText.textContent = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
  temperature.textContent = `${Math.round(current.temperature_2m)}°C`;
  weatherIcon.textContent = weatherMeta.icon;
  weatherDescription.textContent = weatherMeta.label;
  feelsLike.textContent = `${Math.round(current.apparent_temperature)}°C`;
  humidity.textContent = `${current.relative_humidity_2m}%`;
  wind.textContent = `${Math.round(current.wind_speed_10m)} km/h`;
  pressure.textContent = `${Math.round(current.pressure_msl)} hPa`;
  lastUpdated.textContent = `Updated ${new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
  renderAIInsight(current, daily);
  statusMessage.textContent = 'Live weather data is ready.';

  if (map && place.latitude && place.longitude) {
    const nextView = [place.latitude, place.longitude];
    if (!marker) {
      marker = L.marker(nextView).addTo(map);
    } else {
      marker.setLatLng(nextView);
    }
    map.setView(nextView, Math.max(map.getZoom(), 6));
  }

  forecastCards.innerHTML = '';
  daily.time.slice(0, 7).forEach((day, index) => {
    const meta = WEATHER_CODES[daily.weather_code[index]] || { label: 'Unknown', icon: '🌈' };
    const card = document.createElement('article');
    card.className = 'forecast-card';
    card.innerHTML = `
      <div class="day">${new Date(day).toLocaleDateString(undefined, { weekday: 'short' })}</div>
      <span class="forecast-icon">${meta.icon}</span>
      <div>${meta.label}</div>
      <div class="temp-range">${Math.round(daily.temperature_2m_min[index])}° / ${Math.round(daily.temperature_2m_max[index])}°</div>
    `;
    forecastCards.appendChild(card);
  });
}

async function initialize() {
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const reverseRes = await fetch(`https://geocoding-api.open-meteo.com/v1/reverse?latitude=${position.coords.latitude}&longitude=${position.coords.longitude}&language=en&format=json`);
          const reverseData = await reverseRes.json();
          const place = reverseData.results?.[0];
          if (place?.name) {
            await fetchWeather(place.name);
            return;
          }
        } catch (error) {
          console.warn('Location lookup failed, falling back to London.', error);
        }
        await fetchWeather('London');
      },
      async () => {
        await fetchWeather('London');
      }
    );
  } else {
    await fetchWeather('London');
  }
}

searchButton.addEventListener('click', async () => {
  const query = cityInput.value.trim();
  if (!query) {
    statusMessage.textContent = 'Please enter a city name.';
    return;
  }
  await fetchWeather(query);
});

cityInput.addEventListener('keydown', async (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    const query = cityInput.value.trim();
    if (!query) {
      statusMessage.textContent = 'Please enter a city name.';
      return;
    }
    await fetchWeather(query);
  }
});

setInterval(() => {
  fetchWeather(currentQuery).catch((error) => {
    console.error(error);
    statusMessage.textContent = error.message;
  });
}, 10 * 60 * 1000);

initializeMap();
initialize().catch((error) => {
  statusMessage.textContent = error.message;
});
