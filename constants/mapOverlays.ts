// External GIS overlay layers shown on the price map.
// Served as WMS images by the CommunityGIS GeoServer (geonode.communitygis.in).
//
// To add or change a layer, edit OVERLAY_LAYERS below. `layer` is the
// "workspace:name" shown on the dataset's page on geonode.communitygis.in.
// A layer whose `layer` is empty is hidden from the app.
//
// NOTE: a layer only draws if it is public on GeoNode
// (dataset > Share > "Anyone" can view). Private layers draw nothing.

export const GEONODE_WMS_URL = "https://geonode.communitygis.in/geoserver/ows";

export type OverlayId = "roads" | "apmc" | "ertc";

export interface OverlayLayer {
  id: OverlayId;
  /** GeoServer layer name, e.g. "geonode:maharashtra_roads" */
  layer: string;
  /** Key in t.map used for the toggle label */
  labelKey: "overlayRoads" | "overlayApmc" | "overlayErtc";
  /** Colour of the toggle chip dot (match the layer style on GeoNode) */
  color: string;
  /** Point layers: tapping the map shows details of the nearest feature */
  identifiable: boolean;
  /** Hide below this zoom so big line layers don't slow the map */
  minZoom?: number;
  opacity?: number;
}

export const OVERLAY_LAYERS: OverlayLayer[] = [
  {
    id: "roads",
    layer: "geonode:maharashtra_roads", // "OSM roads : October 2026 downloads"
    labelKey: "overlayRoads",
    color: "#E67E22",
    identifiable: false,
    minZoom: 8,
    opacity: 0.85,
  },
  {
    id: "apmc",
    layer: "geonode:maha_apmc_master",
    labelKey: "overlayApmc",
    color: "#C0392B",
    identifiable: true,
  },
  {
    id: "ertc",
    layer: "", // TODO: set the ERTC layer name from geonode.communitygis.in
    labelKey: "overlayErtc",
    color: "#8E44AD",
    identifiable: true,
  },
];

export const AVAILABLE_OVERLAYS = OVERLAY_LAYERS.filter((o) => !!o.layer);
