const map = L.map('map').setView([23.6, -102.5], 5);

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap'
}).addTo(map);

setTimeout(() => {
    map.invalidateSize();
}, 500);


let geoLayer;
let indicadores;
let anioSeleccionado = 2022;

let hospitalLayer = L.markerClusterGroup();

function obtenerColor(valor) {

    if (valor >= 60) return "#800026";
    if (valor >= 50) return "#BD0026";
    if (valor >= 40) return "#E31A1C";
    if (valor >= 30) return "#FC4E2A";
    if (valor >= 20) return "#FD8D3C";

    return "#FEB24C";
}

function actualizarColores() {

    if (!geoLayer || !indicadores) return;

    geoLayer.eachLayer(layer => {

        const clave = layer.feature.properties.cvegeo;
        const valores = indicadores.data[clave];

        const indice = indicadores.years.indexOf(
            String(anioSeleccionado)
        );

        const pobreza = valores ? valores[indice] : null;

        layer.setStyle({

            fillColor: pobreza !== null && pobreza !== undefined
                ? obtenerColor(pobreza)
                : "#cccccc",

            fillOpacity: 0.75,
            color: "#333333",
            weight: 1

        });

    });

    console.log("Colores actualizados:", anioSeleccionado);
}

Promise.all([

    fetch('data/estados.geojson').then(response => {
        if (!response.ok) throw new Error("Error al cargar GeoJSON");
        return response.json();
    }),

    fetch('data/indicadores.json').then(response => {
        if (!response.ok) throw new Error("Error al cargar indicadores");
        return response.json();
    })

])

.then(([geoData, indicadoresData]) => {

    indicadores = indicadoresData;

    console.log("Estados encontrados:", geoData.features.length);
    console.log("Indicadores cargados correctamente");

    geoLayer = L.geoJSON(geoData, {

        style: function(feature) {

            const clave = feature.properties.cvegeo;
            const valores = indicadores.data[clave];

            const indice = indicadores.years.indexOf(
                String(anioSeleccionado)
            );

            const pobreza = valores ? valores[indice] : null;

            return {
                fillColor: pobreza !== null && pobreza !== undefined
                    ? obtenerColor(pobreza)
                    : "#cccccc",
                color: "#333333",
                weight: 1,
                fillOpacity: 0.75
            };
        },
    
        onEachFeature: function(feature, layer) {

            const nombre = feature.properties.nom_agee || "Estado";
            const clave = feature.properties.cvegeo;

           layer.bindTooltip(() => {

                const valores = indicadores.data[clave];

                const indice = indicadores.years.indexOf(
                    String(anioSeleccionado)
                );

                const pobreza = valores ? valores[indice] : null;

                return `
                    <strong>${nombre}</strong><br>
                    Año: ${anioSeleccionado}<br>
                    Pobreza: ${
                        pobreza !== null && pobreza !== undefined
                            ? pobreza + "%"
                            : "Sin datos"
                    }
                `;
            });

            layer.on('mouseover', function(e) {

                e.target.setStyle({
                    weight: 3,
                    color: "#222222",
                    fillOpacity: 0.95
                });

                e.target.bringToFront();
            });

            layer.on('mouseout', function(e) {
                geoLayer.resetStyle(e.target);
            });

            layer.on('click', function() {

                const detalle = document.getElementById('detail');

                const valores = indicadores.data[clave];

                const indice = indicadores.years.indexOf(
                    String(anioSeleccionado)
                );

                const pobreza = valores ? valores[indice] : null;

                if (detalle) {

                    detalle.innerHTML = `
                        <h2>${nombre}</h2>

                        <p><strong>Año:</strong> ${anioSeleccionado}</p>

                        <p><strong>Pobreza:</strong>
                        ${
                            pobreza !== null && pobreza !== undefined
                                ? pobreza + "%"
                                : "Sin datos"
                        }</p>
                    `;
                }

                console.log("Estado seleccionado:", nombre);
            });

        }

    }).addTo(map);


    map.fitBounds(geoLayer.getBounds());

    console.log("Estados de México cargados correctamente");

    actualizarColores();

})

.catch(error => {
    console.error("Error al cargar los datos:", error);
});
const selectorAnio = document.getElementById('year');

if (selectorAnio) {

    selectorAnio.value = String(anioSeleccionado);

    selectorAnio.addEventListener('change', function() {

        anioSeleccionado = Number(this.value);

        actualizarColores();

        console.log("Año seleccionado:", anioSeleccionado);
    });
}

fetch('data/hospitales.json')

    .then(response => {
        if (!response.ok) throw new Error("Error al cargar hospitales");
        return response.json();
    })

    .then(hospitales => {

        hospitalLayer.clearLayers();

        hospitales.forEach(hospital => {

            const marcador = L.marker([
                hospital.lat,
                hospital.lng
            ]);

            marcador.bindPopup(`
                <strong>${hospital.nombre}</strong><br>
                Estado: ${hospital.estado}
            `);

            hospitalLayer.addLayer(marcador);
        });

        console.log("Hospitales cargados:", hospitales.length);

        if (checkboxHospitales && checkboxHospitales.checked) {
            map.addLayer(hospitalLayer);
        }

    })

    .catch(error => {
        console.error("Error al cargar hospitales:", error);
    });

const checkboxHospitales = document.getElementById('hospitals');

if (checkboxHospitales) {

    checkboxHospitales.addEventListener('change', function() {

        if (this.checked) {

            map.addLayer(hospitalLayer);
            console.log("Hospitales visibles");

        } else {

            map.removeLayer(hospitalLayer);
            console.log("Hospitales ocultos");

        }

    });

}
