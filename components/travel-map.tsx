"use client"

import { useEffect, useRef } from "react"
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet"
import L from "leaflet"
import "leaflet/dist/leaflet.css"

// Fix for default markers in react-leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
})

interface TravelEntry {
  id: string
  destination: string
  notes: string
  start_date: string
  end_date: string
  transportation: "plane" | "car" | "ship" | "train" | "bicycle" | ""
  latitude: number | null
  longitude: number | null
  photos: string[]
  videos: string[]
  accommodation: string
  budget: number
  currency: string
  rating: number
  tags: string[]
  created_at: string
  user_id: string
}

interface TravelMapProps {
  entries: TravelEntry[]
  className?: string
}

// Helper function to validate coordinates
const isValidCoordinate = (lat: number | null | undefined, lng: number | null | undefined): boolean => {
  if (lat === undefined || lat === null || lng === undefined || lng === null) return false
  if (isNaN(lat) || isNaN(lng)) return false
  if (lat < -90 || lat > 90) return false
  if (lng < -180 || lng > 180) return false
  return true
}

// Helper function to clamp coordinates to valid ranges
const clampCoordinates = (lat: number, lng: number): [number, number] => {
  const clampedLat = Math.max(-90, Math.min(90, lat))
  const clampedLng = Math.max(-180, Math.min(180, lng))
  return [clampedLat, clampedLng]
}

export default function TravelMap({ entries, className = "" }: TravelMapProps) {
  const mapRef = useRef<L.Map | null>(null)

  // Filter entries with valid coordinates
  const validEntries = entries.filter((entry) => isValidCoordinate(entry.latitude, entry.longitude))

  // Default center (India)
  const defaultCenter: [number, number] = [20.5937, 78.9629]
  const defaultZoom = 5

  // Calculate map center based on entries
  const getMapCenter = (): [number, number] => {
    if (validEntries.length === 0) return defaultCenter

    const avgLat = validEntries.reduce((sum, entry) => sum + (entry.latitude || 0), 0) / validEntries.length
    const avgLng = validEntries.reduce((sum, entry) => sum + (entry.longitude || 0), 0) / validEntries.length

    return clampCoordinates(avgLat, avgLng)
  }

  const mapCenter = getMapCenter()

  useEffect(() => {
    // Fit map to show all markers if there are valid entries
    if (mapRef.current && validEntries.length > 0) {
      const bounds = L.latLngBounds(
        validEntries.map((entry) => {
          const [lat, lng] = clampCoordinates(entry.latitude || 0, entry.longitude || 0)
          return [lat, lng] as [number, number]
        }),
      )
      mapRef.current.fitBounds(bounds, { padding: [20, 20] })
    }
  }, [validEntries])

  return (
    <div className={`relative ${className}`}>
      <MapContainer
        center={mapCenter}
        zoom={defaultZoom}
        style={{ height: "100%", width: "100%" }}
        ref={mapRef}
        className="rounded-lg"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {validEntries.map((entry) => {
          const [lat, lng] = clampCoordinates(entry.latitude || 0, entry.longitude || 0)

          return (
            <Marker key={entry.id} position={[lat, lng]}>
              <Popup>
                <div className="p-2 min-w-[200px]">
                  <h3 className="font-bold text-lg mb-2">{entry.destination}</h3>
                  <p className="text-sm text-gray-600 mb-2">{entry.notes}</p>
                  <div className="text-xs text-gray-500">
                    <p>Start: {new Date(entry.start_date).toLocaleDateString()}</p>
                    {entry.end_date && <p>End: {new Date(entry.end_date).toLocaleDateString()}</p>}
                    {entry.budget && (
                      <p>
                        Budget: {entry.currency || "USD"} {entry.budget}
                      </p>
                    )}
                  </div>
                  {entry.tags && entry.tags.length > 0 && (
                    <div className="mt-2">
                      {entry.tags.slice(0, 3).map((tag, index) => (
                        <span
                          key={index}
                          className="inline-block bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded mr-1 mb-1"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </Popup>
            </Marker>
          )
        })}
      </MapContainer>

      {validEntries.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-800/50 rounded-lg">
          <div className="text-center text-white">
            <p className="text-lg font-semibold mb-2">No travel entries with coordinates</p>
            <p className="text-sm text-gray-300">
              Add some travel entries with latitude and longitude to see them on the map!
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
