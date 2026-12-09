import React, { useMemo, useRef, useCallback, useEffect, ForwardedRef } from "react";
import { View, Text } from "react-native";
import WebView from "react-native-webview";
import { MAP_CONFIG } from "@/constants/mapConfig";
import { mapStyles } from "./mapStyles";
import { useTranslation } from "@/hooks/useTranslation";
import { AVAILABLE_OVERLAYS, GEONODE_WMS_URL, OverlayId } from "@/constants/mapOverlays";

// Type definitions
interface LocationCoords {
  latitude?: number;
  longitude?: number;
}

interface Location {
  coords?: LocationCoords;
  latitude?: number;
  longitude?: number;
}

interface Crop {
  name?: string;
  commodity?: string;
  pricePerUnit?: number;
  location?: Location;
}

interface MarkerPosition {
  latitude: number;
  longitude: number;
}

interface InteractiveMapProps {
  markerPosition: MarkerPosition | null;
  allCrops: Crop[];
  radius: number;
  selectedCrop: string;
  selectedMapType: string;
  activeOverlays?: OverlayId[];
  onMarkerMove: (position: MarkerPosition) => void;
}

interface WebViewMessage {
  type: string;
  latitude: number;
  longitude: number;
}

const InteractiveMap = React.forwardRef((
  {
    markerPosition,
    allCrops,
    radius,
    selectedCrop,
    selectedMapType,
    activeOverlays = [],
    onMarkerMove,
  }: InteractiveMapProps,
  ref: ForwardedRef<WebView>
) => {
  const { t } = useTranslation();

  // Use forwarded ref or create local ref
  const localWebViewRef = useRef<WebView>(null);
  const webViewRef = ref || localWebViewRef;

  // Latest overlay selection, read when the map HTML is (re)built so a reload keeps the layers on
  const activeOverlaysRef = useRef<OverlayId[]>(activeOverlays);
  activeOverlaysRef.current = activeOverlays;
  const activeOverlaysKey = activeOverlays.join(",");

  // Turn GeoNode overlay layers on/off without reloading the map
  useEffect(() => {
    if (webViewRef && typeof webViewRef === 'object' && 'current' in webViewRef && webViewRef.current) {
      webViewRef.current.injectJavaScript(
        `if (window.setOverlays) { window.setOverlays(${JSON.stringify(activeOverlaysKey ? activeOverlaysKey.split(",") : [])}); } true;`
      );
    }
  }, [activeOverlaysKey, webViewRef]);

  // Calculate zoom level based on radius (max 500km)
  const getZoomForRadius = useCallback((radiusKm: number): number => {
    if (radiusKm <= 1) return 14;
    if (radiusKm <= 5) return 12;
    if (radiusKm <= 10) return 11;
    if (radiusKm <= 25) return 10;
    if (radiusKm <= 50) return 9;
    if (radiusKm <= 100) return 8;
    if (radiusKm <= 200) return 7;
    if (radiusKm <= 300) return 6;
    if (radiusKm <= 400) return 5;
    return 5; // For 500km
  }, []);

  // Update radius dynamically without re-rendering the whole map
  useEffect(() => {
    if (webViewRef && typeof webViewRef === 'object' && 'current' in webViewRef && webViewRef.current) {
      const radiusMeters = radius * 1000;
      const radiusLabel = `${radius}km`;

      const jsCode = `
        (function() {
          if (window.radiusCircle && window.map) {
            window.radiusCircle.setRadius(${radiusMeters});

            // Update radius label
            if (window.radiusLabel) {
              window.map.removeLayer(window.radiusLabel);
              window.radiusLabel = L.marker(window.radiusCircle.getLatLng(), {
                icon: L.divIcon({
                  className: 'radius-label',
                  html: '<div style="background: rgba(73, 167, 96, 0.9); color: white; padding: 4px 8px; border-radius: 12px; font-size: 12px; font-weight: bold; white-space: nowrap; box-shadow: 0 2px 4px rgba(0,0,0,0.3);">${radiusLabel} radius</div>',
                  iconSize: [0, 0],
                  iconAnchor: [0, -20]
                })
              }).addTo(window.map);
            }

            // Fit map to show entire circle
            window.map.fitBounds(window.radiusCircle.getBounds(), { padding: [20, 20], maxZoom: ${getZoomForRadius(radius)} });
          }
        })();
        true;
      `;

      webViewRef.current.injectJavaScript(jsCode);
    }
  }, [radius, webViewRef, getZoomForRadius]);

  // Generate proper Leaflet map HTML
  const mapHtml = useMemo(() => {
    if (!markerPosition) return "";

    const { latitude, longitude } = markerPosition;

    // Filter and process crop markers
    const filteredCrops = allCrops.filter((crop) => {
      if (!crop) return false;
      const cropNameToCheck = crop.name || crop.commodity;
      return cropNameToCheck && cropNameToCheck.toLowerCase() === selectedCrop.toLowerCase();
    });

    console.log('InteractiveMap: Total crops:', allCrops.length);
    console.log('InteractiveMap: Selected crop:', selectedCrop);
    console.log('InteractiveMap: Filtered crops:', filteredCrops.length);

    const selectedCropMarkers = filteredCrops.map((crop) => {
      let lat = crop.location?.coords?.latitude;
      let lon = crop.location?.coords?.longitude;

      // If coordinates are 0,0 or invalid, skip this crop
      if (!lat || !lon || (lat === 0 && lon === 0)) {
        console.warn('InteractiveMap: Crop has invalid coordinates, skipping:', {
          cropName: crop.name || crop.commodity,
          originalCoords: crop.location?.coords
        });
        return ""; // Return empty string to filter out invalid markers
      }

      // Calculate distance for marker styling
      const distance = Math.sqrt(
        Math.pow((lat - latitude) * 111319.9, 2) +
        Math.pow((lon - longitude) * 111319.9 * Math.cos((latitude * Math.PI) / 180), 2)
      );

      const isInsideRadius = distance <= radius * 1000;
      const markerColor = isInsideRadius ? "#49A760" : "#FFA500";

      return `L.marker([${lat}, ${lon}], {
          icon: L.divIcon({
            className: 'custom-crop-marker',
            html: '<div style="background-color: ${markerColor}; width: 18px; height: 18px; border-radius: 50%; border: 2px solid white; box-shadow: 0 2px 6px rgba(0,0,0,0.4);"></div>',
            iconSize: [20, 20],
            iconAnchor: [10, 10]
          })
        }).addTo(map).bindPopup('<div style="font-family: Arial, sans-serif;"><strong>${crop.name}</strong><br>Price: ₹${crop.pricePerUnit}<br>Distance: ${Math.round(distance)}m</div>');`;
    })
      .filter(marker => marker !== ""); // Remove empty markers

    console.log('InteractiveMap: Valid markers created:', selectedCropMarkers.length);

    const markerHtml = selectedCropMarkers.join("");

    // Choose tile layer based on map type
    const tileLayer = selectedMapType === "street"
      ? `L.tileLayer('https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png', { maxZoom: 20, attribution: '© ' })`
      : `L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: '© ' })`;

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
          <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
          <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
          <style>
            body { margin: 0; }
            #map { height: 100vh; width: 100vw; }
            .custom-crop-marker, .custom-marker, .user-location-marker {
              background: transparent !important;
              border: none !important;
            }
            .user-location-marker {
              z-index: 1000 !important;
              pointer-events: auto !important;
            }
          </style>
        </head>
        <body>
          <div id="map"></div>
          <script>
            console.log('Initializing Leaflet map at:', ${latitude}, ${longitude});
            var map = L.map('map', {
              zoomControl: false
            }).setView([${latitude}, ${longitude}], ${MAP_CONFIG.DEFAULT_ZOOM});

            // Add zoom control to bottom right
            L.control.zoom({
              position: 'bottomright'
            }).addTo(map);

            ${tileLayer}.addTo(map);

            // ---- GeoNode overlay layers (OSM roads, APMC, ERTC) ----
            map.createPane('geonodePane');
            map.getPane('geonodePane').style.zIndex = 350;
            var OVERLAY_DEFS = ${JSON.stringify(AVAILABLE_OVERLAYS)};
            var WMS_URL = ${JSON.stringify(GEONODE_WMS_URL)};
            var overlayLayers = {};
            var activeOverlayIds = [];

            OVERLAY_DEFS.forEach(function(def) {
              overlayLayers[def.id] = L.tileLayer.wms(WMS_URL, {
                layers: def.layer,
                format: 'image/png',
                transparent: true,
                version: '1.1.1',
                exceptions: 'application/vnd.ogc.se_blank',
                tiled: true,
                pane: 'geonodePane',
                opacity: def.opacity || 1,
                minZoom: def.minZoom || 0,
                maxZoom: 20,
                attribution: 'CommunityGIS'
              });
            });

            window.setOverlays = function(ids) {
              activeOverlayIds = ids || [];
              OVERLAY_DEFS.forEach(function(def) {
                var layer = overlayLayers[def.id];
                var on = activeOverlayIds.indexOf(def.id) !== -1;
                if (on && !map.hasLayer(layer)) layer.addTo(map);
                if (!on && map.hasLayer(layer)) map.removeLayer(layer);
              });
            };
            window.setOverlays(${JSON.stringify(activeOverlaysRef.current)});

            function escapeHtml(v) {
              return String(v).replace(/[&<>"']/g, function(c) {
                return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
              });
            }

            // Tap on the map: show details of the nearest APMC / ERTC point
            map.on('click', function(e) {
              var queryLayers = OVERLAY_DEFS.filter(function(def) {
                return def.identifiable && activeOverlayIds.indexOf(def.id) !== -1;
              }).map(function(def) { return def.layer; });
              if (queryLayers.length === 0) return;

              var size = map.getSize();
              var point = map.latLngToContainerPoint(e.latlng, map.getZoom());
              var params = {
                service: 'WMS', version: '1.1.1', request: 'GetFeatureInfo',
                layers: queryLayers.join(','), query_layers: queryLayers.join(','),
                styles: '', srs: 'EPSG:4326', bbox: map.getBounds().toBBoxString(),
                width: size.x, height: size.y, x: Math.round(point.x), y: Math.round(point.y),
                info_format: 'application/json', feature_count: 1, buffer: 15
              };
              var url = WMS_URL + L.Util.getParamString(params, WMS_URL);

              fetch(url).then(function(r) { return r.json(); }).then(function(data) {
                if (!data || !data.features || data.features.length === 0) return;
                var f = data.features[0];
                var props = f.properties || {};
                var typeName = String(f.id || '').split('.')[0];
                var def = OVERLAY_DEFS.filter(function(d) { return d.layer.split(':').pop() === typeName; })[0];
                var heading = def ? def.id.toUpperCase() : typeName.replace(/_/g, ' ');
                var rows = Object.keys(props).filter(function(k) {
                  var v = props[k];
                  return v !== null && v !== '' && typeof v !== 'object' && !/^(fid|ogc_fid|id|gid|geom|the_geom|objectid)$/i.test(k);
                }).slice(0, 8).map(function(k) {
                  return '<tr><td style="color:#666;padding-right:6px;vertical-align:top;">' + escapeHtml(k) + '</td><td><b>' + escapeHtml(props[k]) + '</b></td></tr>';
                }).join('');
                L.popup({ maxWidth: 260 })
                  .setLatLng(e.latlng)
                  .setContent('<div style="font-family: Arial, sans-serif; font-size: 12px;"><div style="font-weight:bold;color:#1F4E3D;margin-bottom:4px;">' + escapeHtml(heading) + '</div><table>' + rows + '</table></div>')
                  .openOn(map);
              }).catch(function(err) {
                console.log('Overlay info lookup failed', err);
              });
            });
            console.log('Map initialized successfully');

            // Add draggable search location marker (blue pin)
            var searchMarker = L.marker([${latitude}, ${longitude}], {
              draggable: true,
              icon: L.divIcon({
                className: 'user-location-marker',
                html: '<div style="position: relative; width: 20px; height: 20px;"><div style="background: #4A90E2; width: 16px; height: 16px; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); border: 2px solid white; box-shadow: 0 2px 6px rgba(0,0,0,0.5); position: absolute; top: 0; left: 2px;"></div><div style="background: white; width: 6px; height: 6px; border-radius: 50%; position: absolute; top: 3px; left: 7px; z-index: 1;"></div></div>',
                iconSize: [20, 20],
                iconAnchor: [10, 20]
              })
            }).addTo(map);

            searchMarker.bindPopup('<div style="font-family: Arial, sans-serif; text-align: center;"><strong>🔍 Search Location</strong><br><small>Drag this pin to explore different areas</small></div>');

            // Handle marker drag events
            searchMarker.on('dragstart', function(event) {
              searchMarker.closePopup();
              // Disable map dragging while marker is being dragged
              map.dragging.disable();
            });

            searchMarker.on('drag', function(event) {
              var position = searchMarker.getLatLng();
              // Update circle position during drag for real-time feedback
              if (window.radiusCircle) {
                window.radiusCircle.setLatLng(position);
              }
              // Update radius label position
              if (window.radiusLabel) {
                window.radiusLabel.setLatLng(position);
              }
            });

            searchMarker.on('dragend', function(event) {
              var position = searchMarker.getLatLng();
              // Re-enable map dragging
              map.dragging.enable();

              searchMarker.bindPopup('<div style="font-family: Arial, sans-serif; text-align: center;"><strong>📍 New Search Location</strong><br><small>Lat: ' + position.lat.toFixed(4) + '</small><br><small>Lng: ' + position.lng.toFixed(4) + '</small></div>').openPopup();

              window.ReactNativeWebView.postMessage(JSON.stringify({
                type: 'markerMoved',
                latitude: position.lat,
                longitude: position.lng
              }));
            });

            // Add circle for radius (store reference for drag updates)
            window.radiusCircle = L.circle([${latitude}, ${longitude}], {
              color: '#49A760',
              fillColor: '#49A760',
              fillOpacity: 0.15,
              radius: ${radius * 1000},
              weight: 2,
              dashArray: '5, 5'
            }).addTo(map);

            // Auto-fit map to show the entire radius circle with appropriate zoom
            if (${radius} > 0) {
              map.fitBounds(window.radiusCircle.getBounds(), { padding: [20, 20], maxZoom: ${getZoomForRadius(radius)} });
            }

            // Add radius label (store reference for drag updates)
            window.radiusLabel = L.marker([${latitude}, ${longitude}], {
              icon: L.divIcon({
                className: 'radius-label',
                html: '<div style="background: rgba(73, 167, 96, 0.9); color: white; padding: 4px 8px; border-radius: 12px; font-size: 12px; font-weight: bold; white-space: nowrap; box-shadow: 0 2px 4px rgba(0,0,0,0.3);">${radius}km radius</div>',
                iconSize: [0, 0],
                iconAnchor: [0, -20]
              })
            }).addTo(map);

            // Add crop markers
            ${markerHtml}

            console.log('Red marker, circle, and crop markers added to map');
          </script>
        </body>
      </html>
    `;
  // eslint-disable-next-line react-hooks/exhaustive-deps -- radius changes handled by useEffect injection
  }, [markerPosition, allCrops, selectedCrop, selectedMapType, getZoomForRadius]);

  // Handle messages from WebView
  const handleWebViewMessage = useCallback(
    (event: any) => {
      try {
        const data: WebViewMessage = JSON.parse(event.nativeEvent.data);
        console.log("WebView message received:", data);

        if (data.type === "markerMoved") {
          onMarkerMove({
            latitude: data.latitude,
            longitude: data.longitude,
          });
        }
      } catch (error) {
        console.error("Error parsing WebView message:", error);
      }
    },
    [onMarkerMove]
  );

  // Key for WebView re-rendering - radius removed to prevent full re-renders
  const webViewKey = useMemo(
    () => `map-${markerPosition?.latitude}-${markerPosition?.longitude}-${selectedCrop}-${selectedMapType}-${allCrops.length}`,
    [markerPosition, selectedCrop, selectedMapType, allCrops.length]
  );

  // Debug logging
  console.log('InteractiveMap render check:', {
    hasMarkerPosition: !!markerPosition,
    markerPosition,
    hasMapHtml: !!mapHtml,
    mapHtmlLength: mapHtml?.length || 0,
    allCropsLength: allCrops.length,
    selectedCrop
  });

  if (!markerPosition) {
    console.log('InteractiveMap: No marker position, using default location');
    // Use default location (Delhi, India) if no position is available
    
    return (
      <View style={mapStyles.mapLoading}>
        <Text style={mapStyles.mapLoadingText}>{t.ui.loadingMap}</Text>
        <Text style={{ fontSize: 12, color: '#666', marginTop: 5 }}>
          {t.ui.defaultLocationNotice}
        </Text>
      </View>
    );
  }

  if (!mapHtml) {
    console.log('InteractiveMap: No map HTML generated');
    return (
      <View style={mapStyles.mapLoading}>
        <Text style={mapStyles.mapLoadingText}>{t.ui.preparingMap}</Text>
        <Text style={{ fontSize: 12, color: '#666', marginTop: 5 }}>
          {t.ui.generatingMap}
        </Text>
      </View>
    );
  }

  return (
    <WebView
      key={webViewKey}
      ref={webViewRef}
      source={{ html: mapHtml }}
      style={mapStyles.map}
      scrollEnabled={false}
      javaScriptEnabled={true}
      domStorageEnabled={true}
      onMessage={handleWebViewMessage}
      onError={(syntheticEvent) => {
        const { nativeEvent } = syntheticEvent;
        console.error("WebView error: ", nativeEvent);
        // You could set an error state here to show a retry button
      }}
      onHttpError={(syntheticEvent) => {
        const { nativeEvent } = syntheticEvent;
        console.error("WebView HTTP error: ", nativeEvent.statusCode);
      }}
      onLoadStart={() => console.log('Map loading started...')}
      onLoadEnd={() => console.log('Map loading completed')}
      startInLoadingState={true}
      renderLoading={() => (
        <View style={mapStyles.mapLoading}>
          <Text style={mapStyles.mapLoadingText}>{t.ui.loadingMap}</Text>
        </View>
      )}
    />
  );
});

export default InteractiveMap;