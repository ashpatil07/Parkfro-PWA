
"use strict";

/* ==========================================
   PARKFRO PWA - PARKING DATA LAYER
   DEVELOPMENT DATA ONLY
========================================== */

window.ParkfroData = (function () {

    const DEFAULT_LOCATION = {

        latitude: 21.1458,
        longitude: 79.0882

    };

    const PARKING_DATA = [

        {
            id: "DEMO-001",
            name: "P1 Parking",
            address: "Demo location near Sitabuldi",
            area: "Sitabuldi",
            type: "Covered",
            latitude: 21.1469,
            longitude: 79.0891,
            demo: true
        },

        {
            id: "DEMO-002",
            name: "Central Parking",
            address: "Demo location near Civil Lines",
            area: "Civil Lines",
            type: "Open",
            latitude: 21.1498,
            longitude: 79.0808,
            demo: true
        },

        {
            id: "DEMO-003",
            name: "Market Parking",
            address: "Demo location near Dharampeth",
            area: "Dharampeth",
            type: "Covered",
            latitude: 21.1389,
            longitude: 79.0668,
            demo: true
        },

        {
            id: "DEMO-004",
            name: "Smart Home Hingna Parking",
            address: "Demo location near Hingna",
            area: "Hingna",
            type: "Open",
            latitude: 21.0838,
            longitude: 79.0056,
            demo: true
        },

        {
            id: "DEMO-005",
            name: "Wadi Parking",
            address: "Demo location near Wadi",
            area: "Wadi",
            type: "Open",
            latitude: 21.1512,
            longitude: 79.0045,
            demo: true
        },

        {
            id: "DEMO-006",
            name: "Metro Parking",
            address: "Demo location near Ajni",
            area: "Ajni",
            type: "Covered",
            latitude: 21.1242,
            longitude: 79.0836,
            demo: true
        }

    ];

    /* Get all parking locations */

    function getAllParking() {

        return PARKING_DATA.map(
            parking => ({ ...parking })
        );

    }

    /* Get parking by ID */

    function getParkingById(id) {

        const parking = PARKING_DATA.find(
            item => item.id === id
        );

        return parking ? { ...parking } : null;

    }

    /* Haversine distance calculation */

    function calculateDistance(lat1, lon1, lat2, lon2) {

        const values = [lat1, lon1, lat2, lon2];

        if (!values.every(Number.isFinite)) {

            return Infinity;

        }

        const earthRadius = 6371000;

        const toRadians = degrees =>
            degrees * Math.PI / 180;

        const deltaLat = toRadians(lat2 - lat1);

        const deltaLon = toRadians(lon2 - lon1);

        const a =

            Math.sin(deltaLat / 2) ** 2 +

            Math.cos(toRadians(lat1)) *

            Math.cos(toRadians(lat2)) *

            Math.sin(deltaLon / 2) ** 2;

        const safeA = Math.min(
            1,
            Math.max(0, a)
        );

        const c = 2 * Math.atan2(
            Math.sqrt(safeA),
            Math.sqrt(1 - safeA)
        );

        return earthRadius * c;

    }

    /* Format distance */

    function formatDistance(meters) {

        if (!Number.isFinite(meters)) {

            return "—";

        }

        if (meters < 1000) {

            return Math.round(meters) + " m";

        }

        return (meters / 1000).toFixed(1) + " km";

    }

    /* Find nearby parking */

    function getNearbyParking(
        latitude,
        longitude,
        radius = 15000
    ) {

        return getAllParking()

            .map(parking => ({

                ...parking,

                distance: calculateDistance(

                    latitude,
                    longitude,
                    parking.latitude,
                    parking.longitude

                )

            }))

            .filter(parking =>
                parking.distance <= radius
            )

            .sort((a, b) =>
                a.distance - b.distance
            );

    }

    /* Search by name, address or area */

    function searchParking(query) {

        const keyword = String(query || "")
            .trim()
            .toLowerCase();

        if (!keyword) {

            return getAllParking();

        }

        return getAllParking().filter(parking => {

            const searchableText = [

                parking.name,
                parking.address,
                parking.area,
                parking.type

            ].join(" ").toLowerCase();

            return searchableText.includes(keyword);

        });

    }

    return {

        DEFAULT_LOCATION,
        getAllParking,
        getParkingById,
        calculateDistance,
        formatDistance,
        getNearbyParking,
        searchParking

    };

})();
