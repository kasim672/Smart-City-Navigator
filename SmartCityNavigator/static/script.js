// --- Global Variables ---
let map;
let directionsService;
let trafficLayer;
let routeRenderers = [];
let originAutocomplete;
let destinationAutocomplete;
let currentRoutes = [];
let selectedRouteIndex = null;
let realtimeUpdateTimer = null;

const mapStyles = {
  default: [],
  dark: [
    { elementType: "geometry", stylers: [{ color: "#212121" }] },
    { elementType: "labels.text.stroke", stylers: [{ color: "#212121" }] },
    { elementType: "labels.text.fill", stylers: [{ color: "#757575" }] },
    { featureType: "road", elementType: "geometry", stylers: [{ color: "#383838" }] },
    { featureType: "poi", elementType: "labels.text.fill", stylers: [{ color: "#616161" }] },
    { featureType: "water", elementType: "geometry", stylers: [{ color: "#000000" }] },
  ],
  eyeSafe: [
    { elementType: "geometry", stylers: [{ color: "#f2f2f2" }] },
    { elementType: "labels.text.fill", stylers: [{ color: "#5e5e5e" }] },
    { elementType: "labels.text.stroke", stylers: [{ color: "#f2f2f2" }] },
    { featureType: "water", elementType: "geometry", stylers: [{ color: "#cfe8f5" }] },
    { featureType: "road", elementType: "geometry", stylers: [{ color: "#e5e5e5" }] },
    { featureType: "poi", elementType: "geometry", stylers: [{ color: "#f5f5f5" }] },
  ],
};

document.getElementById("map-style").addEventListener("change", (e) => {
  const selectedStyle = e.target.value;
  map.setOptions({ styles: mapStyles[selectedStyle] });
});

// --- Initialization ---
function initMap() {
  map = new google.maps.Map(document.getElementById("map"), {
    center: { lat: 19.076, lng: 72.8777 },
    zoom: 12,
    mapTypeControl: false,
    streetViewControl: false,
    fullscreenControl: true,
  });

  directionsService = new google.maps.DirectionsService();
  // trafficLayer = new google.maps.TrafficLayer();
  // trafficLayer.setMap(map);

  initializeRouteRenderers(3);

  const originInput = document.getElementById("origin");
  const destinationInput = document.getElementById("destination");
  originAutocomplete = new google.maps.places.Autocomplete(originInput);
  destinationAutocomplete = new google.maps.places.Autocomplete(destinationInput);

  originAutocomplete.bindTo("bounds", map);
  destinationAutocomplete.bindTo("bounds", map);

  setupEventListeners();
}

function initializeRouteRenderers(count) {
  routeRenderers = [];
  for (let i = 0; i < count; i++) {
    const renderer = new google.maps.DirectionsRenderer({
      map: map,
      suppressMarkers: i > 0,
      preserveViewport: false,
      polylineOptions: {
        strokeColor: "#9ca3af",
        strokeOpacity: 0.6,
        strokeWeight: 5,
      },
    });
    routeRenderers.push(renderer);
  }
}

// --- Event Handling ---
function setupEventListeners() {
  document.getElementById("get-route-btn").addEventListener("click", fetchAndDisplayRoutes);
  document.getElementById("realtime-toggle").addEventListener("change", handleRealtimeToggle);
}

function handleRealtimeToggle(e) {
  if (e.target.checked) {
    realtimeUpdateTimer = setInterval(fetchAndDisplayRoutes, 30000);
    console.log("✅ Real-time updates ON");
  } else {
    clearInterval(realtimeUpdateTimer);
    console.log("🛑 Real-time updates OFF");
  }
}

// --- Core Logic ---
async function fetchAndDisplayRoutes() {
  const origin = document.getElementById("origin").value;
  const destination = document.getElementById("destination").value;
  const getRouteBtn = document.getElementById("get-route-btn");
  const routesPanel = document.getElementById("routes-panel");

  if (!origin || !destination) {
    alert("Please enter both origin and destination.");
    return;
  }

  getRouteBtn.disabled = true;
  getRouteBtn.textContent = "Calculating...";
  routesPanel.innerHTML = `<div class="placeholder">Finding the best routes...</div>`;

  try {
    const request = {
      origin,
      destination,
      travelMode: google.maps.TravelMode.DRIVING,
      provideRouteAlternatives: true,
      drivingOptions: { departureTime: new Date() },
    };

    directionsService.route(request, (result, status) => {
      if (status === "OK") {
        currentRoutes = result.routes;
        clearRoutes();

        const colors = ["#4f46e5", "#22c55e", "#f97316", "#ef4444", "#06b6d4"];
        result.routes.forEach((route, i) => {
          if (routeRenderers[i]) {
            routeRenderers[i].setDirections(result);
            routeRenderers[i].setRouteIndex(i);
            routeRenderers[i].setOptions({
              polylineOptions: {
                strokeColor: colors[i % colors.length],
                strokeWeight: 6,
                strokeOpacity: 0.8,
              },
            });
          }
        });

        if (result.routes[0]?.bounds) {
          map.fitBounds(result.routes[0].bounds);
        }

        populateRoutesPanel(colors);
      } else {
        routesPanel.innerHTML = `<div class="placeholder">No routes found (${status}).</div>`;
      }
    });
  } catch (err) {
    console.error("Error:", err);
    routesPanel.innerHTML = `<div class="placeholder">Error: ${err.message}</div>`;
  } finally {
    getRouteBtn.disabled = false;
    getRouteBtn.textContent = "Get Best Routes";
  }
}

function clearRoutes() {
  routeRenderers.forEach((r) => r.setDirections({ routes: [] }));
}

// --- Route Panel ---
function populateRoutesPanel(colors) {
  const panel = document.getElementById("routes-panel");
  panel.innerHTML = "";

  if (!currentRoutes.length) {
    panel.innerHTML = `<div class="placeholder">No routes available.</div>`;
    return;
  }

  currentRoutes.forEach((route, i) => {
    const leg = route.legs[0];
    const duration = leg.duration_in_traffic ? leg.duration_in_traffic.text : leg.duration.text;

    const card = document.createElement("div");
    card.className = `route-card`;
    card.style.backgroundColor = colors[i % colors.length];
    card.innerHTML = `
      <div class="route-summary">
        <div class="route-time">${duration}</div>
        <div class="route-meta">
          <span>${leg.distance.text}</span>
          <span>${route.summary}</span>
        </div>
      </div>
    `;

    // Hover & Click
    card.addEventListener("mouseenter", () => highlightRouteOnMap(i));
    card.addEventListener("mouseleave", () => resetRouteOpacity());
    card.addEventListener("click", () => selectRoute(i));

    panel.appendChild(card);
  });
}

// --- Highlight / Hover ---
function highlightRouteOnMap(index) {
  routeRenderers.forEach((renderer, i) => {
    const polyline = renderer.getPolyline();
    if (!polyline) return;
    if (i === index) {
      polyline.setOptions({ strokeOpacity: 1, strokeWeight: 9 });
    } else {
      polyline.setOptions({ strokeOpacity: 0.3, strokeWeight: 4 });
    }
  });

  document.querySelectorAll(".route-card").forEach((card, i) => {
    card.style.opacity = i === index ? "1" : "0.4";
  });
}

function resetRouteOpacity() {
  routeRenderers.forEach((renderer) => {
    const polyline = renderer.getPolyline();
    if (!polyline) return;
    polyline.setOptions({ strokeOpacity: 0.8, strokeWeight: 6 });
  });
  document.querySelectorAll(".route-card").forEach((card) => (card.style.opacity = "1"));
}

// --- Select Route ---
function selectRoute(index) {
  selectedRouteIndex = index;

  routeRenderers.forEach((renderer, i) => {
    const polyline = renderer.getPolyline();
    if (!polyline) return;
    if (i === index) {
      polyline.setOptions({
        strokeWeight: 10,
        strokeOpacity: 1,
        zIndex: 10,
      });
    } else {
      polyline.setOptions({
        strokeWeight: 4,
        strokeOpacity: 0.2,
        zIndex: 1,
      });
    }
  });

  document.querySelectorAll(".route-card").forEach((card, i) => {
    card.style.opacity = i === index ? "1" : "0.3";
    card.classList.toggle("selected", i === index);
    card.style.boxShadow = i === index ? "0 0 20px rgba(79,70,229,0.8)" : "none";
  });
}

// --- Notification System ---
function showNotification(message, type = "info") {
  const notif = document.createElement("div");
  notif.className = `notification ${type}`;
  notif.textContent = message;
  document.body.appendChild(notif);
  setTimeout(() => notif.classList.add("visible"), 50);
  setTimeout(() => {
    notif.classList.remove("visible");
    setTimeout(() => notif.remove(), 500);
  }, 5000);
}

window.initMap = initMap;
