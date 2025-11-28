let map;
let userMarker;
let userLocation;
let results = [];
let resultMarkers = [];
let currentRoute;
let currentCategory = '';

function initMap() {
    map = L.map('map').setView([42.4247, 18.7712], 13);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19
    }).addTo(map);
}

function showInfo(message, type = 'info') {
    const infoBox = document.getElementById('info');
    infoBox.textContent = message;
    infoBox.className = `info-box ${type}`;
    infoBox.style.display = 'block';
}

function findUserLocation() {
    showInfo('Tražim vašu lokaciju...', 'info');

    if (!navigator.geolocation) {
        showInfo('Vaš pretraživač ne podržava geolokaciju!', 'error');
        return;
    }

    navigator.geolocation.getCurrentPosition(
        (position) => {
            userLocation = {
                lat: position.coords.latitude,
                lng: position.coords.longitude
            };

            map.setView([userLocation.lat, userLocation.lng], 13);

            if (userMarker) {
                map.removeLayer(userMarker);
            }

            const userIcon = L.divIcon({
                className: 'user-marker',
                html: '<div class="pulse"></div>',
                iconSize: [20, 20]
            });

            userMarker = L.marker([userLocation.lat, userLocation.lng], {
                icon: userIcon
            }).addTo(map);
            userMarker.bindPopup('<b>Vaša lokacija</b>').openPopup();

            showInfo('Lokacija pronađena! Izaberite kategoriju za pretragu', 'success');
            document.getElementById('findPlaces').disabled = false;
            document.getElementById('findHospitals').disabled = false;
            document.getElementById('findPharmacies').disabled = false;
            document.getElementById('findGasStations').disabled = false;
            document.getElementById('findCasinos').disabled = false;
        },
        (error) => {
            let errorMessage = 'Greška prilikom pronalaženja lokacije: ';
            switch(error.code) {
                case error.PERMISSION_DENIED:
                    errorMessage += 'Niste dozvolili pristup lokaciji.';
                    break;
                case error.POSITION_UNAVAILABLE:
                    errorMessage += 'Informacije o lokaciji nisu dostupne.';
                    break;
                case error.TIMEOUT:
                    errorMessage += 'Zahtev je istekao.';
                    break;
                default:
                    errorMessage += 'Nepoznata greška.';
            }
            showInfo(errorMessage, 'error');
        }
    );
}

function isOpenNow(openingHours) {
    if (!openingHours || openingHours === '24/7') {
        return { isOpen: true, hours: '24/7' };
    }

    const now = new Date();
    const days = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
    const currentDay = days[now.getDay()];
    const currentTime = now.getHours() * 60 + now.getMinutes();

    const patterns = openingHours.split(';').map(p => p.trim());

    for (let pattern of patterns) {
        if (pattern === '24/7') return { isOpen: true, hours: openingHours };

        const dayMatch = pattern.match(/(Mo|Tu|We|Th|Fr|Sa|Su)(-?)(Mo|Tu|We|Th|Fr|Sa|Su)?/);
        const timeMatch = pattern.match(/(\d{2}):(\d{2})-(\d{2}):(\d{2})/);

        if (dayMatch && timeMatch) {
            const startDay = dayMatch[1];
            const endDay = dayMatch[3] || startDay;
            const startHour = parseInt(timeMatch[1]);
            const startMin = parseInt(timeMatch[2]);
            const endHour = parseInt(timeMatch[3]);
            const endMin = parseInt(timeMatch[4]);

            const startTime = startHour * 60 + startMin;
            const endTime = endHour * 60 + endMin;

            const startDayIndex = days.indexOf(startDay);
            const endDayIndex = days.indexOf(endDay);
            const currentDayIndex = now.getDay();

            let isDayInRange = false;
            if (startDayIndex <= endDayIndex) {
                isDayInRange = currentDayIndex >= startDayIndex && currentDayIndex <= endDayIndex;
            } else {
                isDayInRange = currentDayIndex >= startDayIndex || currentDayIndex <= endDayIndex;
            }

            if (isDayInRange && currentTime >= startTime && currentTime <= endTime) {
                return { isOpen: true, hours: openingHours };
            }
        }
    }

    return { isOpen: false, hours: openingHours };
}

function translateAmenity(amenity) {
    const translations = {
        'restaurant': 'Restoran',
        'cafe': 'Kafić',
        'bar': 'Bar',
        'fast_food': 'Brza hrana',
        'pub': 'Pub'
    };
    return translations[amenity] || amenity;
}

function showRoute(destLat, destLon, placeName) {
    if (!userLocation) {
        showInfo('Prvo morate pronaći svoju lokaciju!', 'error');
        return;
    }

    const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${userLocation.lat},${userLocation.lng}&destination=${destLat},${destLon}&travelmode=driving`;

    window.open(googleMapsUrl, '_blank');

    showInfo(`Otvaram Google Maps za navigaciju do: ${placeName}`, 'success');

    if (currentRoute) {
        map.removeControl(currentRoute);
    }

    currentRoute = L.Routing.control({
        waypoints: [
            L.latLng(userLocation.lat, userLocation.lng),
            L.latLng(destLat, destLon)
        ],
        routeWhileDragging: false,
        showAlternatives: true,
        altLineOptions: {
            styles: [
                {color: 'gray', opacity: 0.5, weight: 5}
            ]
        },
        lineOptions: {
            styles: [{color: '#2196F3', opacity: 0.8, weight: 6}]
        },
        createMarker: function() { return null; }, // Ne kreiraj nove markere
        language: 'sr'
    }).addTo(map);

    currentRoute.on('routesfound', function(e) {
        const routes = e.routes;
        const summary = routes[0].summary;
        const distance = (summary.totalDistance / 1000).toFixed(2);
        const time = Math.round(summary.totalTime / 60);

        showInfo(`Ruta prikazana na mapi: ${distance} km, približno ${time} minuta. Google Maps otvoren u novom tabu.`, 'success');
    });
}

function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
}

async function searchCategory(category, title, icon) {
    if (!userLocation) {
        showInfo('Prvo morate pronaći svoju lokaciju!', 'error');
        return;
    }

    currentCategory = category;
    showInfo(`Tražim ${title.toLowerCase()} u blizini...`, 'info');

    const radius = document.getElementById('radius').value * 1000;
    let query = '';

    switch(category) {
        case 'places':
            query = `
                [out:json][timeout:25];
                (
                    node["amenity"="restaurant"](around:${radius},${userLocation.lat},${userLocation.lng});
                    way["amenity"="restaurant"](around:${radius},${userLocation.lat},${userLocation.lng});
                    node["amenity"="cafe"](around:${radius},${userLocation.lat},${userLocation.lng});
                    way["amenity"="cafe"](around:${radius},${userLocation.lat},${userLocation.lng});
                    node["amenity"="bar"](around:${radius},${userLocation.lat},${userLocation.lng});
                    way["amenity"="bar"](around:${radius},${userLocation.lat},${userLocation.lng});
                    node["amenity"="fast_food"](around:${radius},${userLocation.lat},${userLocation.lng});
                    way["amenity"="fast_food"](around:${radius},${userLocation.lat},${userLocation.lng});
                    node["amenity"="pub"](around:${radius},${userLocation.lat},${userLocation.lng});
                    way["amenity"="pub"](around:${radius},${userLocation.lat},${userLocation.lng});
                );
                out body center;
            `;
            break;
        case 'hospitals':
            query = `
                [out:json][timeout:25];
                (
                    node["amenity"="hospital"](around:${radius},${userLocation.lat},${userLocation.lng});
                    way["amenity"="hospital"](around:${radius},${userLocation.lat},${userLocation.lng});
                    relation["amenity"="hospital"](around:${radius},${userLocation.lat},${userLocation.lng});
                    node["healthcare"="hospital"](around:${radius},${userLocation.lat},${userLocation.lng});
                    way["healthcare"="hospital"](around:${radius},${userLocation.lat},${userLocation.lng});
                );
                out body center;
            `;
            break;
        case 'pharmacies':
            query = `
                [out:json][timeout:25];
                (
                    node["amenity"="pharmacy"](around:${radius},${userLocation.lat},${userLocation.lng});
                    way["amenity"="pharmacy"](around:${radius},${userLocation.lat},${userLocation.lng});
                );
                out body center;
            `;
            break;
        case 'gas_stations':
            query = `
                [out:json][timeout:25];
                (
                    node["amenity"="fuel"](around:${radius},${userLocation.lat},${userLocation.lng});
                    way["amenity"="fuel"](around:${radius},${userLocation.lat},${userLocation.lng});
                );
                out body center;
            `;
            break;
        case 'casinos':
            query = `
                [out:json][timeout:25];
                (
                    node["amenity"="casino"](around:${radius},${userLocation.lat},${userLocation.lng});
                    way["amenity"="casino"](around:${radius},${userLocation.lat},${userLocation.lng});
                    node["leisure"="adult_gaming_centre"](around:${radius},${userLocation.lat},${userLocation.lng});
                    way["leisure"="adult_gaming_centre"](around:${radius},${userLocation.lat},${userLocation.lng});
                    node["amenity"="gambling"](around:${radius},${userLocation.lat},${userLocation.lng});
                    way["amenity"="gambling"](around:${radius},${userLocation.lat},${userLocation.lng});
                );
                out body center;
            `;
            break;
    }

    try {
        const response = await fetch('https://overpass-api.de/api/interpreter', {
            method: 'POST',
            body: query
        });

        if (!response.ok) {
            throw new Error('Greška pri preuzimanju podataka');
        }

        const data = await response.json();

        resultMarkers.forEach(marker => map.removeLayer(marker));
        resultMarkers = [];

        const allResults = data.elements
            .filter(element => {
                const lat = element.lat || (element.center && element.center.lat);
                const lon = element.lon || (element.center && element.center.lon);
                return lat && lon;
            })
            .map(element => {
                const lat = element.lat || element.center.lat;
                const lon = element.lon || element.center.lon;
                const name = element.tags.name || `Neimenovano: ${title}`;
                const distance = calculateDistance(userLocation.lat, userLocation.lng, lat, lon);
                const amenity = element.tags.amenity || element.tags.leisure || category;
                const openingHours = element.tags.opening_hours;

                let openStatus = { isOpen: true, hours: openingHours || 'Nepoznato' };
                if (category === 'places' && openingHours) {
                    openStatus = isOpenNow(openingHours);
                }

                return {
                    id: element.id,
                    name: name,
                    lat: lat,
                    lon: lon,
                    distance: distance,
                    address: element.tags['addr:street'] || element.tags['addr:housenumber'] || 'Nepoznata adresa',
                    phone: element.tags.phone || element.tags['contact:phone'] || 'N/A',
                    amenity: amenity,
                    openingHours: openStatus.hours,
                    isOpen: openStatus.isOpen,
                    website: element.tags.website || element.tags['contact:website'] || null,
                    brand: element.tags.brand || null,
                    operator: element.tags.operator || null,
                    cuisine: element.tags.cuisine || null,
                    emergency: element.tags.emergency || null
                };
            });

        if (category === 'places') {
            results = allResults.filter(r => r.isOpen).sort((a, b) => a.distance - b.distance);
            const closedCount = allResults.length - results.length;
            if (results.length === 0) {
                showInfo(`Pronađeno ${allResults.length} lokala, ali nijedan nije trenutno otvoren.`, 'warning');
                return;
            }
            showInfo(`Pronađeno ${results.length} otvorenih lokala${closedCount > 0 ? ` (${closedCount} zatvorenih)` : ''}`, 'success');
        } else {
            results = allResults.sort((a, b) => a.distance - b.distance);
            if (results.length === 0) {
                showInfo(`Nisu pronađene lokacije u zadatom radijusu.`, 'warning');
                return;
            }
            showInfo(`Pronađeno ${results.length} lokacija u radijusu od ${radius/1000} km`, 'success');
        }

        results.forEach((result, index) => {
            const marker = L.marker([result.lat, result.lon], {
                icon: L.divIcon({
                    className: 'result-marker',
                    html: `<div class="marker-pin">${icon}</div><span class="marker-number">${index + 1}</span>`,
                    iconSize: [30, 42],
                    iconAnchor: [15, 42]
                })
            }).addTo(map);

            let popupContent = `
                <div class="popup-content">
                    <h3>${result.name}</h3>
                    ${category === 'places' && result.isOpen ? '<p class="open-status">✅ Trenutno otvoreno</p>' : ''}
                    <p><strong>Udaljenost:</strong> ${result.distance.toFixed(2)} km</p>
            `;

            if (result.brand) popupContent += `<p><strong>Brend:</strong> ${result.brand}</p>`;
            if (result.operator) popupContent += `<p><strong>Operator:</strong> ${result.operator}</p>`;
            if (result.cuisine) popupContent += `<p><strong>Kuhinja:</strong> ${result.cuisine}</p>`;
            if (result.openingHours && result.openingHours !== 'Nepoznato') {
                popupContent += `<p><strong>Radno vreme:</strong> ${result.openingHours}</p>`;
            }
            if (result.phone !== 'N/A') popupContent += `<p><strong>Telefon:</strong> ${result.phone}</p>`;
            if (result.website) popupContent += `<p><strong>Web:</strong> <a href="${result.website}" target="_blank">Posetite</a></p>`;
            if (result.emergency) popupContent += `<p><strong>Hitna pomoć:</strong> ${result.emergency}</p>`;

            popupContent += `
                    <button class="route-btn" data-lat="${result.lat}" data-lon="${result.lon}" data-name="${result.name}">
                        Prikaži rutu
                    </button>
                </div>
            `;

            marker.bindPopup(popupContent);

            marker.on('popupopen', function() {
                const btn = document.querySelector('.popup-content .route-btn');
                if (btn) {
                    btn.addEventListener('click', function() {
                        const lat = parseFloat(this.dataset.lat);
                        const lon = parseFloat(this.dataset.lon);
                        const name = this.dataset.name;
                        showRoute(lat, lon, name);
                    });
                }
            });

            resultMarkers.push(marker);
        });

        displayResultsList(title, icon);

        const bounds = L.latLngBounds([userLocation.lat, userLocation.lng]);
        results.forEach(r => bounds.extend([r.lat, r.lon]));
        map.fitBounds(bounds, { padding: [50, 50] });

    } catch (error) {
        showInfo('Greška pri pretraživanju: ' + error.message, 'error');
        console.error('Error:', error);
    }
}

function findPlaces() {
    searchCategory('places', 'Otvoreni Lokali', '🍽️');
}

function findHospitals() {
    searchCategory('hospitals', 'Bolnice', '🏥');
}

function findPharmacies() {
    searchCategory('pharmacies', 'Apoteke', '💊');
}

function findGasStations() {
    searchCategory('gas_stations', 'Benzinske Pumpe', '⛽');
}

function findCasinos() {
    searchCategory('casinos', 'Kazina', '🎰');
}

function displayResultsList(title, icon) {
    const listContainer = document.getElementById('resultsItems');
    const titleElement = document.getElementById('resultsTitle');
    titleElement.textContent = `${title} (${results.length})`;

    listContainer.innerHTML = '';

    if (results.length === 0) {
        listContainer.innerHTML = '<p>Nema pronađenih lokacija.</p>';
        return;
    }

    results.forEach((result, index) => {
        const item = document.createElement('div');
        item.className = 'result-item';
        item.innerHTML = `
            <div class="result-number">${index + 1}</div>
            <div class="result-icon">${icon}</div>
            <div class="result-info">
                <h4>${result.name}</h4>
                ${currentCategory === 'places' ? `<p class="result-type">${translateAmenity(result.amenity)}</p>` : ''}
                <p class="distance">${result.distance.toFixed(2)} km od vas</p>
                ${result.openingHours && result.openingHours !== 'Nepoznato' ? `<p class="open-hours">🕒 ${result.openingHours}</p>` : ''}
                ${result.brand ? `<p class="brand">🏷️ ${result.brand}</p>` : ''}
                ${result.cuisine ? `<p class="cuisine">🍴 ${result.cuisine}</p>` : ''}
                ${result.phone !== 'N/A' ? `<p class="phone">📞 ${result.phone}</p>` : ''}
            </div>
            <button class="btn-route" data-lat="${result.lat}" data-lon="${result.lon}" data-name="${result.name}">
                Prikaži rutu
            </button>
        `;

        const btn = item.querySelector('.btn-route');
        btn.addEventListener('click', function() {
            const lat = parseFloat(this.dataset.lat);
            const lon = parseFloat(this.dataset.lon);
            const name = this.dataset.name;
            showRoute(lat, lon, name);
        });

        listContainer.appendChild(item);
    });
}

document.getElementById('findLocation').addEventListener('click', findUserLocation);
document.getElementById('findPlaces').addEventListener('click', findPlaces);
document.getElementById('findHospitals').addEventListener('click', findHospitals);
document.getElementById('findPharmacies').addEventListener('click', findPharmacies);
document.getElementById('findGasStations').addEventListener('click', findGasStations);
document.getElementById('findCasinos').addEventListener('click', findCasinos);

window.onload = initMap;
