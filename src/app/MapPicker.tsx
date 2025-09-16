"use client";
import { MapContainer, TileLayer, Marker, useMapEvents, MapContainerProps } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import React, { useState } from "react";

// Fix default marker icon issue in leaflet
if (typeof window !== "undefined" && L && L.Icon && L.Icon.Default) {
  L.Icon.Default.mergeOptions({
    iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
    iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
    shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  });
}

type MapPickerProps = {
  onPick: (lat: number, lng: number) => void;
};

function LocationMarker({ onPick }: MapPickerProps) {
  const [position, setPosition] = useState<[number, number] | null>(null);
  useMapEvents({
    click(e: L.LeafletMouseEvent) {
      setPosition([e.latlng.lat, e.latlng.lng]);
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return position ? <Marker position={position} /> : null;
}

export default function MapPicker({ onPick }: MapPickerProps) {
  return (
    <div style={{ height: 300, width: "100%", margin: "1rem 0" }}>
      <MapContainer center={[20, 78]} zoom={5} style={{ height: "100%", width: "100%" }} scrollWheelZoom={true}>
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />
        <LocationMarker onPick={onPick} />
      </MapContainer>
    </div>
  );
}
