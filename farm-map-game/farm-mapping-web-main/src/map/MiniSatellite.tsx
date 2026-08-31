import { useEffect, useRef } from "react";
import maplibregl from "maplibre-gl";
import { satelliteMiniStyle } from "../lib/mapStyle";

/** Small non-interactive satellite preview centered on a point. */
export default function MiniSatellite({ lng, lat }: { lng: number; lat: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    const map = new maplibregl.Map({
      container: ref.current,
      style: satelliteMiniStyle(),
      center: [lng, lat],
      zoom: 15,
      interactive: false,
      attributionControl: false,
    });
    mapRef.current = map;
    map.on("load", () => {
      new maplibregl.Marker({ color: "#f1c40f" }).setLngLat([lng, lat]).addTo(map);
    });
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [lng, lat]);

  return <div ref={ref} className="h-40 w-full overflow-hidden rounded-lg bg-gray-200" />;
}
