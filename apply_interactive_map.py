#!/usr/bin/env python3
"""Adds the GeoNode overlay layers to components/map/InteractiveMap.tsx.
Usage (from the AgriTradeWatch folder):  python3 apply_interactive_map.py
Makes a backup at components/map/InteractiveMap.tsx.bak first."""
import re, shutil, sys

PATH = sys.argv[1] if len(sys.argv) > 1 else "components/map/InteractiveMap.tsx"
s = open(PATH, encoding="utf-8").read()
if "window.setOverlays" in s:
    sys.exit("Already applied, nothing to do.")
orig = s

def fail(step):
    sys.exit("Could not find the spot for: %s\nNothing was changed. Please share your InteractiveMap.tsx." % step)

# 1. import, placed after the last import line
imports = list(re.finditer(r'^import .*?;[ \t]*$', s, re.M | re.S))
if not imports: fail("imports")
end = imports[-1].end()
s = s[:end] + '\nimport { AVAILABLE_OVERLAYS, GEONODE_WMS_URL, OverlayId } from "@/constants/mapOverlays";' + s[end:]

# 2. prop type
m = re.search(r'(interface InteractiveMapProps\s*\{[^}]*?)(\n\s*onMarkerMove\s*:)', s)
if not m: fail("InteractiveMapProps")
s = s[:m.end(1)] + "\n  activeOverlays?: OverlayId[];" + s[m.end(1):]

# 3. destructured prop
m = re.search(r'(\n(\s*)onMarkerMove,?\s*\n\s*\}\s*:\s*InteractiveMapProps)', s)
if not m: fail("component props")
s = s[:m.start(1)] + "\n" + m.group(2) + "activeOverlays = []," + s[m.start(1):]

# 4. overlay ref + injection effect, after the webViewRef line
m = re.search(r'^\s*const webViewRef = .*;[ \t]*$', s, re.M)
if not m: fail("webViewRef")
s = s[:m.end()] + '''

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
  }, [activeOverlaysKey, webViewRef]);''' + s[m.end():]

# 5. Leaflet code, right after the base tile layer is added
m = re.search(r'^\s*\$\{tileLayer\}\.addTo\(map\);[ \t]*$', s, re.M)
if not m: fail("tileLayer.addTo(map)")
OVERLAY_JS = '            // ---- GeoNode overlay layers (OSM roads, APMC, ERTC) ----\n            map.createPane(\'geonodePane\');\n            map.getPane(\'geonodePane\').style.zIndex = 350;\n            var OVERLAY_DEFS = ${JSON.stringify(AVAILABLE_OVERLAYS)};\n            var WMS_URL = ${JSON.stringify(GEONODE_WMS_URL)};\n            var overlayLayers = {};\n            var activeOverlayIds = [];\n\n            OVERLAY_DEFS.forEach(function(def) {\n              overlayLayers[def.id] = L.tileLayer.wms(WMS_URL, {\n                layers: def.layer,\n                format: \'image/png\',\n                transparent: true,\n                version: \'1.1.1\',\n                exceptions: \'application/vnd.ogc.se_blank\',\n                tiled: true,\n                pane: \'geonodePane\',\n                opacity: def.opacity || 1,\n                minZoom: def.minZoom || 0,\n                maxZoom: 20,\n                attribution: \'CommunityGIS\'\n              });\n            });\n\n            window.setOverlays = function(ids) {\n              activeOverlayIds = ids || [];\n              OVERLAY_DEFS.forEach(function(def) {\n                var layer = overlayLayers[def.id];\n                var on = activeOverlayIds.indexOf(def.id) !== -1;\n                if (on && !map.hasLayer(layer)) layer.addTo(map);\n                if (!on && map.hasLayer(layer)) map.removeLayer(layer);\n              });\n            };\n            window.setOverlays(${JSON.stringify(activeOverlaysRef.current)});\n\n            function escapeHtml(v) {\n              return String(v).replace(/[&<>"\']/g, function(c) {\n                return { \'&\': \'&amp;\', \'<\': \'&lt;\', \'>\': \'&gt;\', \'"\': \'&quot;\', "\'": \'&#39;\' }[c];\n              });\n            }\n\n            // Tap on the map: show details of the nearest APMC / ERTC point\n            map.on(\'click\', function(e) {\n              var queryLayers = OVERLAY_DEFS.filter(function(def) {\n                return def.identifiable && activeOverlayIds.indexOf(def.id) !== -1;\n              }).map(function(def) { return def.layer; });\n              if (queryLayers.length === 0) return;\n\n              var size = map.getSize();\n              var point = map.latLngToContainerPoint(e.latlng, map.getZoom());\n              var params = {\n                service: \'WMS\', version: \'1.1.1\', request: \'GetFeatureInfo\',\n                layers: queryLayers.join(\',\'), query_layers: queryLayers.join(\',\'),\n                styles: \'\', srs: \'EPSG:4326\', bbox: map.getBounds().toBBoxString(),\n                width: size.x, height: size.y, x: Math.round(point.x), y: Math.round(point.y),\n                info_format: \'application/json\', feature_count: 1, buffer: 15\n              };\n              var url = WMS_URL + L.Util.getParamString(params, WMS_URL);\n\n              fetch(url).then(function(r) { return r.json(); }).then(function(data) {\n                if (!data || !data.features || data.features.length === 0) return;\n                var f = data.features[0];\n                var props = f.properties || {};\n                var typeName = String(f.id || \'\').split(\'.\')[0];\n                var def = OVERLAY_DEFS.filter(function(d) { return d.layer.split(\':\').pop() === typeName; })[0];\n                var heading = def ? def.id.toUpperCase() : typeName.replace(/_/g, \' \');\n                var rows = Object.keys(props).filter(function(k) {\n                  var v = props[k];\n                  return v !== null && v !== \'\' && typeof v !== \'object\' && !/^(fid|ogc_fid|id|gid|geom|the_geom|objectid)$/i.test(k);\n                }).slice(0, 8).map(function(k) {\n                  return \'<tr><td style="color:#666;padding-right:6px;vertical-align:top;">\' + escapeHtml(k) + \'</td><td><b>\' + escapeHtml(props[k]) + \'</b></td></tr>\';\n                }).join(\'\');\n                L.popup({ maxWidth: 260 })\n                  .setLatLng(e.latlng)\n                  .setContent(\'<div style="font-family: Arial, sans-serif; font-size: 12px;"><div style="font-weight:bold;color:#1F4E3D;margin-bottom:4px;">\' + escapeHtml(heading) + \'</div><table>\' + rows + \'</table></div>\')\n                  .openOn(map);\n              }).catch(function(err) {\n                console.log(\'Overlay info lookup failed\', err);\n              });\n'
s = s[:m.end()] + "\n\n" + OVERLAY_JS.rstrip("\n") + s[m.end():]

# 6. make sure useRef / useEffect are imported from react
m = re.search(r'import React,?\s*\{([^}]*)\}\s*from\s*["\']react["\'];', s)
if m:
    names = [n.strip() for n in m.group(1).split(",") if n.strip()]
    for need in ("useRef", "useEffect"):
        if need not in names: names.append(need)
    s = s[:m.start(1)] + " " + ", ".join(names) + " " + s[m.end(1):]
elif not (re.search(r'\buseRef\b.*from\s*["\']react', s) and re.search(r'\buseEffect\b.*from\s*["\']react', s)):
    print("Warning: check that useRef and useEffect are imported from react.")

shutil.copyfile(PATH, PATH + ".bak")
open(PATH, "w", encoding="utf-8").write(s)
print("Done. Updated", PATH, "(backup:", PATH + ".bak)")
