export interface Dog {
  id: string;
  name: string;
  photoUrl: string; // Base64 compressed image, URL, or placeholder
  kennel: string;   // "Not currently boarding" or one of the 7 buildings
}

export const BUILDINGS = [
  "Building A1",
  "Building A2",
  "Building A3",
  "Building A4",
  "Building B4",
  "Building B5",
  "Building B6"
] as const;

export type KennelStatus = typeof BUILDINGS[number] | "Not currently boarding";

export const DEFAULT_KENNEL_STATUS: KennelStatus = "Not currently boarding";

// Predefined list of cute dog avatar templates for staff to quickly select as an alternative to upload
export const PRESET_DOG_PHOTOS = [
  { name: "Golden Retriever", url: "https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&q=80&w=200" },
  { name: "German Shepherd", url: "https://images.unsplash.com/photo-1589941013453-ec89f33b5e95?auto=format&fit=crop&q=80&w=200" },
  { name: "French Bulldog", url: "https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?auto=format&fit=crop&q=80&w=200" },
  { name: "Siberian Husky", url: "https://images.unsplash.com/photo-1531804055935-76f44d7c3621?auto=format&fit=crop&q=80&w=200" },
  { name: "Corgi", url: "https://images.unsplash.com/photo-1583511655826-05700d52f4d9?auto=format&fit=crop&q=80&w=200" },
  { name: "Border Collie", url: "https://images.unsplash.com/photo-1503256207526-0d5d80fa2f47?auto=format&fit=crop&q=80&w=200" },
  { name: "Poodle", url: "https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&q=80&w=200" },
  { name: "Beagle", url: "https://images.unsplash.com/photo-1505628346881-b72b27e84530?auto=format&fit=crop&q=80&w=200" }
];
