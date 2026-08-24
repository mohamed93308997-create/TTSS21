import { useEffect, useState } from "react";

const weatherCodes = {
  0:["Clear sky","☀️"], 1:["Mainly clear","🌤️"], 2:["Partly cloudy","⛅"],
  3:["Overcast","☁️"], 45:["Fog","🌫️"], 48:["Rime fog","🌫️"],
  51:["Light drizzle","🌦️"], 53:["Drizzle","🌦️"], 55:["Heavy drizzle","🌧️"],
  61:["Light rain","🌦️"], 63:["Rain","🌧️"], 65:["Heavy rain","🌧️"],
  71:["Light snow","🌨️"], 73:["Snow","❄️"], 75:["Heavy snow","❄️"],
  80:["Rain showers","🌦️"], 81:["Rain showers","🌧️"], 82:["Heavy showers","⛈️"],
  95:["Thunderstorm","⛈️"], 96:["Storm + hail","⛈️"], 99:["Storm + hail","⛈️"]
};

function getWeather(code) {
  return weatherCodes[code] || ["Unknown","🌡️"];
}

function getTheme(temp) {
  if (temp >= 35) return "hot";
  if (temp >= 25) return "warm";
  if (temp >= 15) return "mild";
  if (temp >= 5) return "cool";
  return "cold";
}

function dayName(date) {
  return new Date(date).toLocaleDateString("en-US", { weekday:"short" });
}

async function findPlace(name) {
  const res = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=10&language=en&format=json`
  );
  if (!res.ok) throw new Error("Could not search for the location.");
  const data = await res.json();
  if (!data.results?.length) throw new Error("Country or city not found. Try another name.");

  // Prefer an exact match, then countries, then the first result.
  const exact = data.results.find(
    r => r.name?.toLowerCase() === name.trim().toLowerCase()
  );
  return exact || data.results.find(r => r.feature_code === "PCLI") || data.results[0];
}

async function getWeatherData(lat, lon) {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=5`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Weather data is unavailable.");
  return res.json();
}

export default function App() {
  const [query, setQuery] = useState("Cairo");
  const [searchHint, setSearchHint] = useState("Search any city or country");
  const [city, setCity] = useState(null);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function searchWeather(name = query) {
    if (!name.trim()) return;
    setLoading(true);
    setError("");
    try {
      const location = await findPlace(name);
      const weather = await getWeatherData(location.latitude, location.longitude);
      setSearchHint(`Weather found for ${location.name}${location.country ? `, ${location.country}` : ""}`);
      setCity(location);
      setData(weather);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { searchWeather("Cairo"); }, []);

  const current = data?.current;
  const daily = data?.daily;
  const placeLabel = city
    ? [city.name, city.admin1, city.country].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(", ")
    : "";
  const [description, icon] = current ? getWeather(current.weather_code) : ["Loading...","🌤️"];
  const theme = current ? getTheme(current.temperature_2m) : "mild";

  return (
    <main className={`app ${theme}`}>
      <div className="glow glow1"></div><div className="glow glow2"></div>

      <section className="shell">
        <header className="topbar">
          <div className="brand">
            <div className="logo">☁</div>
            <div><h1>SkyCast</h1><span>Simple weather. Clear decisions.</span></div>
          </div>
          <div className="api">● Open-Meteo • Free API</div>
        </header>

        <div className="search">
          <div className="input">
            <span>⌕</span>
            <div className="input-wrap">
              <input value={query}
                onChange={e => setQuery(e.target.value)}
                onKeyDown={e => e.key === "Enter" && searchWeather()}
                placeholder="Search for any city or country..." />
              <small>{searchHint}</small>
            </div>
          </div>
          <button onClick={() => searchWeather()} disabled={loading}>
            {loading ? "Searching..." : "Search"}
          </button>
        </div>

        {error && <div className="error">{error}</div>}

        {data && city && (
          <>
            <section className="hero card">
              <div className="hero-main">
                <div>
                  <p className="eyebrow">CURRENT WEATHER</p>
                  <h2>{city.name}</h2>
                  <p className="muted">{placeLabel}</p>
                  <p className="muted">{city.country_code || "Worldwide"} • {city.timezone}</p>
                </div>
                <div className="weather-icon">{icon}</div>
                <div className="temp">
                  <strong>{Math.round(current.temperature_2m)}°</strong>
                  <span>{description}</span>
                </div>
              </div>

              <div className="hero-stats">
                <div><span>Feels like</span><b>{Math.round(current.apparent_temperature)}°</b></div>
                <div><span>Humidity</span><b>{current.relative_humidity_2m}%</b></div>
                <div><span>Wind</span><b>{Math.round(current.wind_speed_10m)} km/h</b></div>
              </div>
            </section>

            <section className="forecast">
              <div className="section-head">
                <div><p className="eyebrow">NEXT 5 DAYS</p><h3>Forecast</h3></div>
                <span className="muted">{data.timezone}</span>
              </div>

              <div className="forecast-grid">
                {daily.time.map((date, i) => {
                  const [desc, dayIcon] = getWeather(daily.weather_code[i]);
                  return (
                    <article className="card forecast-card" key={date}>
                      <span>{i === 0 ? "Today" : dayName(date)}</span>
                      <div className="day-icon">{dayIcon}</div>
                      <strong>{Math.round(daily.temperature_2m_max[i])}°</strong>
                      <small>{Math.round(daily.temperature_2m_min[i])}° min</small>
                      <em>{desc}</em>
                    </article>
                  );
                })}
              </div>
            </section>

            <section className="details">
              <div className="card detail">🌡️ <div><small>Temperature</small><b>{Math.round(current.temperature_2m)}°C</b></div></div>
              <div className="card detail">💧 <div><small>Humidity</small><b>{current.relative_humidity_2m}%</b></div></div>
              <div className="card detail">💨 <div><small>Wind speed</small><b>{Math.round(current.wind_speed_10m)} km/h</b></div></div>
              <div className="card detail">🕐 <div><small>Updated</small><b>{new Date(current.time).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}</b></div></div>
            </section>
          </>
        )}

        <footer>Built with React • Open-Meteo API • No API key required</footer>
      </section>
    </main>
  );
}