let map;
let marcadores = [];
let marcadorExtra;
let controlRuta;
let ubicacionUsuario;
let watchId;
let satelliteLayer;
let poligono;
let traficoLayer;
let bicisLayer;
let mensaje = "Punto por defecto";
let urlDestino = "";
const iconos = {
    default: L.icon({ iconUrl: "assets/img/Logo_TrainShier2.jpeg", iconSize: [40, 41], iconAnchor: [12, 41], popupAnchor: [1, -34] }),
    Biblioteca: L.icon({ iconUrl: "assets/img/Biblioteca.png", iconSize: [32, 32], iconAnchor: [16, 32], popupAnchor: [0, -32] }),
    Campamento: L.icon({ iconUrl: "assets/img/Campamento.png", iconSize: [40, 40], iconAnchor: [20, 40], popupAnchor: [0, -40] }),
    Corazon: L.icon({ iconUrl: "assets/img/Corazon.png", iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34] }),
    Taberna: L.icon({ iconUrl: "assets/img/Taberna.png", iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34] }),
    custom: null
};

function iniciarMapa() {
    if (map) return;
    map = L.map("map").setView([4.7110, -74.0721], 15);

    const osm = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "© OpenStreetMap" }).addTo(map);
    satelliteLayer = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", { attribution: "© Esri" });

    L.control.layers({ "OSM Estándar": osm, "Satelital": satelliteLayer }, {}).addTo(map);

    map.locate({ setView: false });
    map.on("locationfound", e => {
        ubicacionUsuario = e.latlng;
        L.marker(ubicacionUsuario).addTo(map).bindPopup("Ubicación actual");
    });

    map.on("click", e => {
        if (marcadorExtra) map.removeLayer(marcadorExtra);
        marcadorExtra = L.marker(e.latlng).addTo(map)
            .bindPopup(`Lat: ${e.latlng.lat}<br>Lng: ${e.latlng.lng}`)
            .openPopup();
    });

    actualizarMarcadores();
}

function procesarCoords(contenido) {
    limpiarMarcadores();
    const lineas = contenido.split('\n').filter(line => line.trim());
    const coordsList = [];
    lineas.forEach((line, index) => {
        const partes = line.split(',');
        const lat = parseFloat(partes[0]);
        const lng = parseFloat(partes[1]);
        if (!isNaN(lat) && !isNaN(lng)) {
            const msg = partes[2] ? partes[2].trim() : "Punto cargado";
            const url = partes[3] ? partes[3].trim() : "";
            const iconoKey = partes[4] ? partes[4].trim() : "default";
            agregarMarcador(lat, lng, msg, url, iconoKey, index);
            coordsList.push({ lat, lng, msg, url });
        }
    });
    mostrarListaCoordenadas(coordsList);
    if (coordsList.length > 0) {
        map.setView([coordsList[0].lat, coordsList[0].lng], 15);
    }
}

function agregarMarcador(lat, lng, msg, url, iconoKey, index) {
    let icon = iconos[iconoKey] || iconos.default;
    if (iconoKey === 'custom') {
        const customUrl = document.getElementById('customIconUrl').value.trim() || 'https://your-hosted-custom-icon.png'; // Reemplaza con URL de tu PNG de PowerPoint
        icon = L.icon({ iconUrl: customUrl, iconSize: [32, 32], iconAnchor: [16, 32], popupAnchor: [0, -32] });
    }
    const marcador = L.marker([lat, lng], { icon }).addTo(map);
    let popup = `<b>${msg}</b><br>Lat: ${lat}<br>Lng: ${lng}`;
    if (url) popup += `<br><a href="${url}" target="_blank">Abrir enlace</a>`;
    popup += `<br><img src="${imageUrls[index % imageUrls.length]}" alt="Imagen ${index + 1}" style="width:150px;height:150px;">`; // Imagen diferente por marcador
    marcador.bindPopup(popup).openPopup();
    marcadores.push(marcador);
}

function mostrarListaCoordenadas(coordsList) {
    const listDiv = document.getElementById('coordsList');
    listDiv.innerHTML = '<h3>Coordenadas Cargadas:</h3>';
    if (coordsList.length > 1) {
        const ul = document.createElement('ul');
        coordsList.forEach(coord => {
            const li = document.createElement('li');
            li.textContent = `Lat: ${coord.lat}, Lng: ${coord.lng} - ${coord.msg}`;
            ul.appendChild(li);
        });
        listDiv.appendChild(ul);
    } else {
        listDiv.innerHTML += '<p>Solo una coordenada cargada.</p>';
    }
}

function limpiarMarcadores() {
    marcadores.forEach(m => map.removeLayer(m));
    marcadores = [];
    document.getElementById('coordsList').innerHTML = '';
}

function cargarDesdeArchivo() {
    const file = document.getElementById("fileInput").files[0];
    if (!file) return alert("Selecciona un archivo TXT");
    const reader = new FileReader();
    reader.onload = e => procesarCoords(e.target.result);
    reader.readAsText(file);
}

function cambiarIconoPrincipal() {
    const iconoKey = document.getElementById("iconoSelect").value;
    if (marcadores.length > 0) {
        marcadores.forEach((m, i) => {
            let icon = iconos[iconoKey] || iconos.default;
            if (iconoKey === 'custom') {
                const customUrl = document.getElementById('customIconUrl').value.trim() || 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png';
                icon = L.icon({ iconUrl: customUrl, iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34] });
            }
            m.setIcon(icon);
        });
    }
}

function borrarMarcador() {
    limpiarMarcadores();
    if (controlRuta) map.removeControl(controlRuta);
}

function trazarRuta() {
    if (!ubicacionUsuario || marcadores.length === 0) return alert("Falta ubicación o marcadores");
    if (controlRuta) map.removeControl(controlRuta);
    const waypoints = [ubicacionUsuario];
    marcadores.forEach(m => waypoints.push(m.getLatLng()));
    controlRuta = L.Routing.control({ waypoints, language: "es" }).addTo(map);
}

function centrarMapa() {
    if (marcadores.length > 0) {
        map.setView(marcadores[0].getLatLng(), 15);
    }
}

function marcarNuevo() {
    const lat = prompt("Latitud:");
    const lng = prompt("Longitud:");
    const msg = prompt("Mensaje:");
    const url = prompt("URL (opcional):");
    if (!lat || !lng) return;
    const iconoKey = document.getElementById("iconoSelect").value;
    agregarMarcador(parseFloat(lat), parseFloat(lng), msg || "Nuevo", url, iconoKey);
}

function buscarDireccion() {
    const query = prompt("Dirección:");
    if (!query) return;
    fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=1`)
        .then(r => r.json())
        .then(data => {
            if (!data[0]) return alert("No encontrado");
            const lat = data[0].lat;
            const lng = data[0].lon;
            const iconoKey = document.getElementById("iconoSelect").value;
            agregarMarcador(lat, lng, "Dirección encontrada", "", iconoKey);
            map.setView([lat, lng], 15);
        });
}

function alternarSatelite() {
    if (map.hasLayer(satelliteLayer)) {
        map.removeLayer(satelliteLayer);
    } else {
        satelliteLayer.addTo(map);
    }
}

function iniciarSeguimiento() {
    if (navigator.geolocation) {
        watchId = navigator.geolocation.watchPosition(pos => {
            ubicacionUsuario = L.latLng(pos.coords.latitude, pos.coords.longitude);
            L.marker(ubicacionUsuario).addTo(map).bindPopup("Ubicación actual (seguimiento)").openPopup();
        });
    }
}

function detenerSeguimiento() {
    if (watchId) navigator.geolocation.clearWatch(watchId);
}

function exportarCoordenadas() {
    const coords = marcadores.map(m => {
        const latLng = m.getLatLng();
        return `${latLng.lat},${latLng.lng}`;
    }).join('\n');
    const blob = new Blob([coords], { type: 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'coordenadas.txt';
    a.click();
}

function agregarPoligono() {
    if (marcadores.length < 3) return alert("Necesitas al menos 3 marcadores para un polígono");
    if (poligono) map.removeLayer(poligono);
    const points = marcadores.map(m => m.getLatLng());
    poligono = L.polygon(points, { color: 'red' }).addTo(map);
}

function calcularDistancia() {
    if (marcadores.length < 2 && !ubicacionUsuario) return alert("Necesitas al menos dos puntos para calcular distancia");
    let totalDist = 0;
    let prev = ubicacionUsuario || marcadores[0].getLatLng();
    marcadores.forEach(m => {
        const current = m.getLatLng();
        totalDist += prev.distanceTo(current) / 1000; // km
        prev = current;
    });
    alert(`Distancia total: ${totalDist.toFixed(2)} km`);
}

function agregarCapaTrafico() {
    if (traficoLayer) {
        map.removeLayer(traficoLayer);
        traficoLayer = null;
        return;
    }
    traficoLayer = L.tileLayer('https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png', {
        attribution: 'Tráfico &copy; OSM'
    }).addTo(map);
}

function agregarCapaBicis() {
    if (bicisLayer) {
        map.removeLayer(bicisLayer);
        bicisLayer = null;
        return;
    }
    bicisLayer = L.tileLayer('https://{s}.tile-cyclosm.openstreetmap.fr/cyclosm/{z}/{x}/{y}.png', {
        attribution: 'Bicicletas &copy; OSM'
    }).addTo(map);
}

function calcularAreaPoligono() {
    if (!poligono) return alert("Dibuja un polígono primero");
    const area = L.GeometryUtil.geodesicArea(poligono.getLatLngs()[0]) / 1000000; // km²
    alert(`Área del polígono: ${area.toFixed(2)} km²`);
}

function limpiarTodo() {
    limpiarMarcadores();
    if (controlRuta) map.removeControl(controlRuta);
    if (poligono) map.removeLayer(poligono);
    if (traficoLayer) map.removeLayer(traficoLayer);
    if (bicisLayer) map.removeLayer(bicisLayer);
    if (marcadorExtra) map.removeLayer(marcadorExtra);
    if (satelliteLayer && map.hasLayer(satelliteLayer)) map.removeLayer(satelliteLayer);
    document.getElementById('coordsList').innerHTML = ''; // Limpia lista
    controlRuta = null;
    poligono = null;
    traficoLayer = null;
    bicisLayer = null;
    marcadorExtra = null;
}
function buscarCercanos() {
    if (marcadores.length === 0) return alert("Carga marcadores primero");
    const radio = parseFloat(prompt("Radio en km (ej. 1):")) || 1;
    const center = marcadores[0].getLatLng();
    const delta = radio / 111; // Aprox km to degrees
    fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=5&bounded=1&viewbox=${center.lng - delta},${center.lat - delta},${center.lng + delta},${center.lat + delta}&q=restaurant`)
        .then(r => r.json())
        .then(data => {
            if (data.length === 0) alert("No se encontraron lugares cercanos");
            data.forEach(place => {
                agregarMarcador(place.lat, place.lon, place.display_name, "", "default");
            });
        })
        .catch(error => alert("Error al buscar: " + error.message));
}

function mostrarInfoMapa() {
    const zoom = map.getZoom();
    const center = map.getCenter();
    alert(`Zoom: ${zoom}\nCentro: Lat ${center.lat}, Lng ${center.lng}\nMarcadores: ${marcadores.length}`);
}

function centrarEnUsuario() {
    if (ubicacionUsuario) {
        map.setView(ubicacionUsuario, 15);
    } else {
        alert("Activa geolocalización primero");
    }
}

function zoomIn() {
    map.zoomIn();
}

function zoomOut() {
    map.zoomOut();
}

iniciarMapa();