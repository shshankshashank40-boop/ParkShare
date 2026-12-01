import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { ParkingFacility, ParkingSpace, RankedSearchResult } from '../../types/index.ts';

// Custom Emerald Marker Icon
const createCustomMarker = (price: string, isSelected: boolean) => {
  return L.divIcon({
    className: 'custom-map-marker',
    html: `
      <div style="
        background-color: ${isSelected ? '#111827' : '#059669'};
        color: white;
        padding: 4px 8px;
        border-radius: 9999px;
        font-weight: 700;
        font-size: 11px;
        font-family: inherit;
        border: 2px solid white;
        box-shadow: 0 4px 12px rgba(0,0,0,0.25);
        display: flex;
        align-items: center;
        gap: 4px;
        white-space: nowrap;
        transform: translate(-50%, -100%);
      ">
        <span>₹${price}</span>
      </div>
    `,
    iconSize: [40, 24],
    iconAnchor: [20, 24],
  });
};

function MapUpdater({ center, zoom }: { center: [number, number]; zoom?: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, zoom || 13, { animate: true });
  }, [center, zoom, map]);
  return null;
}

interface LeafletMapProps {
  items: RankedSearchResult[];
  selectedItem?: RankedSearchResult | null;
  onSelect?: (item: RankedSearchResult) => void;
  center?: [number, number];
  zoom?: number;
  height?: string;
}

export const LeafletMap: React.FC<LeafletMapProps> = ({
  items,
  selectedItem,
  onSelect,
  center = [12.9352, 77.6245], // Bengaluru default (Koramangala)
  zoom = 13,
  height = '100%',
}) => {
  // If selected item exists, center on it
  const activeCenter: [number, number] = selectedItem
    ? [selectedItem.facility.location.coordinates[1], selectedItem.facility.location.coordinates[0]]
    : center;

  return (
    <div style={{ height, width: '100%' }} className="relative rounded-2xl overflow-hidden shadow-inner">
      <MapContainer
        center={activeCenter}
        zoom={zoom}
        scrollWheelZoom={true}
        style={{ height: '100%', width: '100%' }}
      >
        <MapUpdater center={activeCenter} zoom={selectedItem ? 14 : zoom} />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {items.map((item) => {
          const [lng, lat] = item.facility.location.coordinates;
          const isSelected = selectedItem?.space._id === item.space._id;
          const hourlyRupees = (item.space.pricing.hourlyRatePaise / 100).toFixed(0);

          return (
            <Marker
              key={item.space._id}
              position={[lat, lng]}
              icon={createCustomMarker(hourlyRupees, isSelected)}
              eventHandlers={{
                click: () => onSelect && onSelect(item),
              }}
            >
              <Popup className="custom-leaflet-popup">
                <div className="p-1 min-w-[200px]">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                      {item.facility.type.replace('_', ' ')}
                    </span>
                    <span className="text-xs font-extrabold text-charcoal-900">
                      ₹{hourlyRupees}/hr
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-charcoal-900 leading-tight">
                    {item.facility.name}
                  </h4>
                  <p className="text-[11px] text-gray-500 mt-0.5">
                    {item.facility.address.area}, {item.facility.address.city}
                  </p>
                  <div className="mt-2 pt-2 border-t border-gray-100 flex items-center justify-between">
                    <span className="text-[10px] text-gray-500 font-medium">
                      {item.distanceKm} km away
                    </span>
                    <button
                      onClick={() => onSelect && onSelect(item)}
                      className="px-2 py-1 bg-emerald-600 text-white rounded text-[11px] font-bold hover:bg-emerald-700"
                    >
                      View & Book
                    </button>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
};
