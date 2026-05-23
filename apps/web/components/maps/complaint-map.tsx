"use client";

import { useMemo, useState } from "react";
import { CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";
import type { Complaint, Category, ComplaintStatus } from "@/types/domain";
import { formatStatus } from "@/lib/utils";

const statusColors: Record<ComplaintStatus, string> = {
  PENDING: "#64748b",
  ASSIGNED: "#2563eb",
  IN_PROGRESS: "#d97706",
  RESOLVED: "#059669",
  REJECTED: "#dc2626"
};

export function ComplaintMap({ complaints }: { complaints: Complaint[] }) {
  const [status, setStatus] = useState<ComplaintStatus | "ALL">("ALL");
  const [category, setCategory] = useState<Category | "ALL">("ALL");
  const filtered = useMemo(
    () => complaints.filter(item => (status === "ALL" || item.status === status) && (category === "ALL" || item.category === category)),
    [category, complaints, status]
  );
  const center = filtered[0] ? [Number(filtered[0].latitude), Number(filtered[0].longitude)] : [22.5726, 88.3639];

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="flex flex-wrap gap-2 border-b border-border p-3">
        <select className="h-8 rounded-md border border-border bg-card px-2 text-xs" value={status} onChange={event => setStatus(event.target.value as ComplaintStatus | "ALL")}>
          {["ALL", "PENDING", "ASSIGNED", "IN_PROGRESS", "RESOLVED", "REJECTED"].map(item => (
            <option key={item} value={item}>{item.replaceAll("_", " ")}</option>
          ))}
        </select>
        <select className="h-8 rounded-md border border-border bg-card px-2 text-xs" value={category} onChange={event => setCategory(event.target.value as Category | "ALL")}>
          {["ALL", "POTHOLE", "GARBAGE", "WATER_LEAKAGE", "BROKEN_STREETLIGHT", "DRAINAGE", "OTHER"].map(item => (
            <option key={item} value={item}>{item.replaceAll("_", " ")}</option>
          ))}
        </select>
      </div>
      <div className="h-[420px]">
        <MapContainer center={center as [number, number]} zoom={12} scrollWheelZoom className="h-full">
          <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          {filtered.map(complaint => (
            <CircleMarker
              key={complaint.id}
              center={[Number(complaint.latitude), Number(complaint.longitude)]}
              radius={complaint.severity === "CRITICAL" ? 10 : 7}
              pathOptions={{ color: statusColors[complaint.status], fillOpacity: 0.7 }}
            >
              <Popup>
                <div className="min-w-52">
                  <strong>{complaint.referenceCode}</strong>
                  <p>{complaint.title}</p>
                  <p>{formatStatus(complaint.status)} · {complaint.category.replaceAll("_", " ")}</p>
                </div>
              </Popup>
            </CircleMarker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
}
