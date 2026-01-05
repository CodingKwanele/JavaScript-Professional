/**
 @ author : Kwanele Dladla 
 @ date : 2022-08-02
 * 
 * Weather Data Plotter Application
 * This script fetches weather data from the OpenWeatherMap API for a specified city
 * and plots the temperature and humidity data using Chart.js. It handles errors
 * and provides user feedback for invalid inputs or network issues. It also includes
 * flu prediction alerts based on weather conditions.
 */

const apiKey = "d7f3bee06920bfcadd628d4ab896d1cf"; 

// Constants
const API_BASE_URL = "https://api.openweathermap.org/data/2.5/forecast";
const TEMP_THRESHOLD_LOW = 0; // Celsius, threshold for cold weather
const HUMIDITY_THRESHOLD_LOW = 30; // Percent, threshold for dry air
const TEMP_UNIT = "metric"; // Temperature unit for API
const TEMP_LABEL = "Temperature (°C)";
const HUMIDITY_LABEL = "Humidity (%)";
const SUCCESS_STATUS = 200; // HTTP Success status code

/**
 * Fetches weather data from OpenWeatherMap API.
 * @param {string} cityName - The name of the city for which to fetch weather data.
 * @returns {Promise<Object>} - The weather data as a JSON object.
 */
async function fetchWeatherData(cityName) 
{
  const apiUrl = `${API_BASE_URL}?q=${encodeURIComponent(cityName)}&appid=${apiKey}&units=${TEMP_UNIT}`;

  try 
  {
    const response = await fetch(apiUrl);
    if (response.status === SUCCESS_STATUS) 
    {
      return response.json(); // Return the JSON data
    } else 
    {
      throw new Error(`HTTP error! Status: ${response.status}`);
    }
  } catch (error) 
  {
    console.error("Error fetching data:", error);
    displayFeedback("Failed to fetch weather data. Please check your city name or network connection.", true);
    return null; // Return null on error
  }
}

/**
 * Processes the weather data to extract relevant information.
 * @param {Object} weatherData - The weather data from the API.
 * @returns {Object|null} - An object containing dates, temperatures, humidity, and statistics or null if processing fails.
 */
function processWeatherData(weatherData) 
{
  if (!weatherData || !weatherData.list) 
  {
    console.error("Invalid weather data");
    displayFeedback("Invalid weather data received.", true);
    return null;
  }

  // Extract the dates, temperatures, and humidity
  const dates = weatherData.list.map(item => item.dt_txt);
  const temperatures = weatherData.list.map(item => item.main.temp);
  const humidity = weatherData.list.map(item => item.main.humidity);

  // Calculate temperature statistics
  const avgTemp = (temperatures.reduce((sum, temp) => sum + temp, 0) / temperatures.length).toFixed(2);
  const minTemp = Math.min(...temperatures).toFixed(2);
  const maxTemp = Math.max(...temperatures).toFixed(2);

  // Determine the temperature trend using switch case
  const initialTemperature = temperatures[0];
  const finalTemperature = temperatures[temperatures.length - 1];
  let temperatureTrend = '';

  switch (true) 
  {
    case initialTemperature > finalTemperature:
      temperatureTrend = "Temperature is decreasing";
      break;
    case initialTemperature < finalTemperature:
      temperatureTrend = "Temperature is increasing";
      break;
    default:
      temperatureTrend = "Temperature is stable";
      break;
  }

  alert(`Temperature Trend: ${temperatureTrend}`);
  alert(`Average Temp: ${avgTemp}°C, Min Temp: ${minTemp}°C, Max Temp: ${maxTemp}°C`);

  // Display temperature statistics
  displayFeedback(`Avg Temp: ${avgTemp}°C, Min Temp: ${minTemp}°C, Max Temp: ${maxTemp}°C`, false);

  // Check for flu alert conditions
  const fluAlert = checkFluAlert(temperatures, humidity);
  if (fluAlert) 
  {
    displayFluAlert(); // Display flu alert if conditions are met
  }

  return { dates, temperatures, humidity };
}

/**
 * Checks for flu alert conditions based on temperature and humidity.
 * A flu alert is triggered if both cold and dry conditions are detected.
 * @param {number[]} temperatures - The temperature data.
 * @param {number[]} humidity - The humidity data.
 * @returns {boolean} - Whether the conditions suggest a higher risk of flu.
 */
function checkFluAlert(temperatures, humidity) 
{
  // Check for cold conditions
  const coldConditions = temperatures.some(temp => temp < TEMP_THRESHOLD_LOW);
  // Check for dry conditions
  const dryConditions = humidity.some(hum => hum < HUMIDITY_THRESHOLD_LOW);
  // Return true if both conditions are met
  return coldConditions && dryConditions;
}

/**
 * Displays an alert for flu risk based on current weather conditions.
 * This function provides immediate feedback to the user if a flu alert is detected.
 */
function displayFluAlert() 
{
  const alertMessage = "Flu Alert: Cold and dry conditions detected, higher risk of flu.";
  displayFeedback(alertMessage, true);
  alert(alertMessage); // Optional: Pop up an alert dialog for immediate attention
}

/**
 * Plots weather data using Chart.js.
 * @param {Object} data - The data containing dates, temperatures, and humidity.
 */
function plotWeatherData(data) {
  const { dates, temperatures, humidity } = data;
  const ctx = document.getElementById('weatherChart').getContext('2d');

  // Check if a chart already exists and destroy it
  if (window.weatherChart && typeof window.weatherChart.destroy === 'function') 
  {
    window.weatherChart.destroy();
  }

  // Prepare flu alert data for chart
  const fluAlertData = temperatures.map((temp, index) => 
  {
    return checkFluAlert([temp], [humidity[index]]) ? temp : NaN; // Only mark flu alert days
  });

  // Create a new chart instance and assign it to window.weatherChart
  window.weatherChart = new Chart(ctx, {
    type: 'line',
    data: 
    {
      labels: dates,
      datasets: [{
        label: TEMP_LABEL,
        data: temperatures,
        borderColor: 'rgba(75, 192, 192, 1)',
        borderWidth: 2,
        fill: false
      }, {
        label: HUMIDITY_LABEL,
        data: humidity,
        borderColor: 'rgba(255, 99, 132, 1)',
        borderWidth: 2,
        fill: false,
        yAxisID: 'y1'
      }, {
        label: 'Flu Alert',
        data: fluAlertData,
        borderColor: 'rgba(255, 0, 0, 1)',
        borderWidth: 5,
        pointBackgroundColor: 'red',
        pointRadius: 5,
        fill: false,
        showLine: false,
        yAxisID: 'y'
      }]
    },
    options: 
    {
      scales: {
        x: {
          type: 'time',
          time: 
          {
            unit: 'hour',
            tooltipFormat: 'MMM D, hA'
          },
          title: 
          {
            display: true,
            text: 'Date/Time'
          }
        },
        y: {
          beginAtZero: true,
          title: 
          {
            display: true,
            text: TEMP_LABEL
          }
        },
        y1: {
          beginAtZero: true,
          position: 'right',
          title: 
          {
            display: true,
            text: HUMIDITY_LABEL
          }
        }
      },
      plugins: {
        legend: {
          display: true,
          position: 'top'
        },
        tooltip: {
          enabled: true
        }
      },
      responsive: true,
      maintainAspectRatio: false
    }
  });
}

/**
 * Displays feedback to the user.
 * @param {string} message - The message to display.
 * @param {boolean} isError - Whether the message is an error message.
 */
function displayFeedback(message, isError) 
{
  const feedbackElement = document.getElementById('feedback');
  feedbackElement.innerText = message;
  feedbackElement.style.color = isError ? 'red' : 'green';
}

/**
 * Validates the city name using regex.
 * @param {string} cityName - The city name to validate.
 * @returns {boolean} - Whether the city name is valid.
 */
function validateCityName(cityName) 
{
  const cityNameRegex = /^[a-zA-Z\s]+$/; // Regex to allow only letters and spaces
  return cityNameRegex.test(cityName);
}

/**
 * Analyzes temperature and humidity data over a sliding window to detect prolonged risk conditions.
 * @param {number[]} temperatures - Array of daily average temperatures.
 * @param {number[]} humidity - Array of daily average humidity values.
 * @param {number} days - Number of consecutive days to consider for a prolonged risk condition.
 * @returns {boolean[]} - Array indicating whether each day is part of a prolonged risk period.
 */
function analyzeProlongedRiskConditions(temperatures, humidity, days) 
{
  let riskDays = new Array(temperatures.length).fill(false);
  for (let i = 0; i <= temperatures.length - days; i++) {
    let tempRisk = temperatures.slice(i, i + days).every(temp => temp < TEMP_THRESHOLD_LOW);
    let humidRisk = humidity.slice(i, i + days).every(hum => hum < HUMIDITY_THRESHOLD_LOW);
    if (tempRisk && humidRisk) {
      for (let j = i; j < i + days; j++) {
        riskDays[j] = true;
      }
    }
  }
  return riskDays;
}

/**
 * Handles the fetching and plotting of weather data.
 */
async function handleFetchWeatherData() 
{
  const cityName = document.getElementById('cityInput').value.trim();

  if (!cityName) {
    displayFeedback("City name cannot be empty.", true);
    return;
  }

  if (!validateCityName(cityName)) {
    displayFeedback("Invalid city name. Please use only letters and spaces.", true);
    return;
  }

  const weatherData = await fetchWeatherData(cityName);
  if (!weatherData) {
    return;
  }

  const data = processWeatherData(weatherData);
  if (!data) {
    return;
  }

  plotWeatherData(data);
}

// Add event listener to the fetch data button
document.getElementById('fetchDataButton').addEventListener('click', handleFetchWeatherData);
