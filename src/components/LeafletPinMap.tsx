import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { AlertCircle, Crosshair } from 'lucide-react';
import type { Language } from '../types';
import { getTranslations } from '../lib/i18n';

const MANSEHRA_CENTER: [number, number] = [34.3313, 73.198];

interface Props {
  lat: number;
  lng: number;
  lang: Language;
  onChange: (coords: { lat: number; lng: number }) => void;
}

export function LeafletPinMap({ lat, lng, lang, onChange }: Props) {
  const t = getTranslations(lang);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const [tileError, setTileError] = useState(false);

  const initialLat = lat !== 0 ? lat : MANSEHRA_CENTER[0];
  const initialLng = lng !== 0 ? lng : MANSEHRA_CENTER[1];

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    try {
      const map = L.map(containerRef.current, {
        center: [initialLat, initialLng],
        zoom: 13,
        zoomControl: true,
        attributionControl: true,
      });

      const tileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors',
      });

      let errorCount = 0;
      tileLayer.on('tileerror', () => {
        errorCount += 1;
        if (errorCount >= 2) {
          setTileError(true);
        }
      });
      tileLayer.on('tileload', () => {
        setTileError(false);
      });
      tileLayer.addTo(map);

      const pinIcon = L.divIcon({
        className: 'barq-pin-icon',
        html: `<div style="width:26px;height:26px;border-radius:9999px;background:linear-gradient(135deg,#FF7A00,#E61900);border:3px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.32);"></div>`,
        iconSize: [26, 26],
        iconAnchor: [13, 13],
      });

      const marker = L.marker([initialLat, initialLng], {
        draggable: true,
        icon: pinIcon,
      }).addTo(map);

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        onChange({
          lat: Number(pos.lat.toFixed(6)),
          lng: Number(pos.lng.toFixed(6)),
        });
      });

      map.on('click', (e: L.LeafletMouseEvent) => {
        marker.setLatLng(e.latlng);
        onChange({
          lat: Number(e.latlng.lat.toFixed(6)),
          lng: Number(e.latlng.lng.toFixed(6)),
        });
      });

      mapRef.current = map;
      markerRef.current = marker;

      setTimeout(() => {
        map.invalidateSize();
      }, 150);
    } catch {
      setTileError(true);
    }

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (markerRef.current && lat !== 0 && lng !== 0) {
      const current = markerRef.current.getLatLng();
      if (Math.abs(current.lat - lat) > 0.00001 || Math.abs(current.lng - lng) > 0.00001) {
        markerRef.current.setLatLng([lat, lng]);
        mapRef.current?.panTo([lat, lng], { animate: true });
      }
    }
  }, [lat, lng]);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextLat = Number(pos.coords.latitude.toFixed(6));
        const nextLng = Number(pos.coords.longitude.toFixed(6));
        onChange({ lat: nextLat, lng: nextLng });
        markerRef.current?.setLatLng([nextLat, nextLng]);
        mapRef.current?.setView([nextLat, nextLng], 15);
      },
      () => {
        setTileError(true);
      },
      { timeout: 6000 }
    );
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A5D66]">
        <span>
          {lang === 'ur'
            ? 'پن لگانے کے لیے نقشے پر کلک کریں یا مارکر گھسیٹیں۔'
            : 'Click the map or drag the pin to mark your exact spot.'}
        </span>
        <button
          type="button"
          onClick={handleUseMyLocation}
          className="inline-flex items-center gap-1.5 font-semibold text-[#0B0B0C] hover:text-[#E81D00] transition-colors whitespace-nowrap"
        >
          <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
          {lang === 'ur' ? 'موجودہ مقام استعمال کریں' : 'Use current location'}
        </button>
      </div>

      <div className="relative w-full h-60 rounded-xl overflow-hidden border border-[#E4E6EA] bg-[#F5F6F7]">
        <div ref={containerRef} className="w-full h-full" />
        {tileError && (
          <div className="absolute inset-x-0 bottom-0 bg-[#0B0B0C]/90 text-white px-3 py-2 text-xs flex items-center gap-2 z-10">
            <AlertCircle className="w-4 h-4 shrink-0 text-[#FF7A00]" aria-hidden="true" />
            <span>{t.common.offlineMapNote}</span>
          </div>
        )}
      </div>

      <p className="text-xs text-[#5A5D66] tabular-nums">
        {lat !== 0 && lng !== 0
          ? `${lat.toFixed(5)}, ${lng.toFixed(5)}`
          : lang === 'ur'
            ? 'ابھی کوئی پن منتخب نہیں (اختیاری)'
            : 'No map pin set yet (optional)'}
      </p>
    </div>
  );
}
