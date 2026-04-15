// In-memory database (replace with real DB like MongoDB/PostgreSQL in production)
export const vpnServers = [
  {
    id: "us-east-1",
    name: "New York",
    country: "United States",
    city: "New York",
    region: "US East",
    latitude: 40.7128,
    longitude: -74.0060,
    ip: "198.51.100.1",
    publicKey: "placeholder_public_key_us_east",
    endpoint: "us-east-1.vpn.example.com:51820",
    status: "online",
    load: 45,
    bandwidth: "1000 Mbps",
    users: 234,
    maxUsers: 500,
    protocol: "WireGuard",
    lastUpdated: new Date(),
  },
  {
    id: "eu-west-1",
    name: "London",
    country: "United Kingdom",
    city: "London",
    region: "EU West",
    latitude: 51.5074,
    longitude: -0.1278,
    ip: "198.51.100.2",
    publicKey: "placeholder_public_key_eu_west",
    endpoint: "eu-west-1.vpn.example.com:51820",
    status: "online",
    load: 62,
    bandwidth: "1000 Mbps",
    users: 310,
    maxUsers: 500,
    protocol: "WireGuard",
    lastUpdated: new Date(),
  },
  {
    id: "eu-central-1",
    name: "Frankfurt",
    country: "Germany",
    city: "Frankfurt",
    region: "EU Central",
    latitude: 50.1109,
    longitude: 8.6821,
    ip: "198.51.100.3",
    publicKey: "placeholder_public_key_eu_central",
    endpoint: "eu-central-1.vpn.example.com:51820",
    status: "online",
    load: 38,
    bandwidth: "1000 Mbps",
    users: 190,
    maxUsers: 500,
    protocol: "WireGuard",
    lastUpdated: new Date(),
  },
  {
    id: "ap-southeast-1",
    name: "Singapore",
    country: "Singapore",
    city: "Singapore",
    region: "Asia Pacific",
    latitude: 1.3521,
    longitude: 103.8198,
    ip: "198.51.100.4",
    publicKey: "placeholder_public_key_ap_southeast",
    endpoint: "ap-southeast-1.vpn.example.com:51820",
    status: "online",
    load: 71,
    bandwidth: "800 Mbps",
    users: 355,
    maxUsers: 500,
    protocol: "WireGuard",
    lastUpdated: new Date(),
  },
  {
    id: "ap-northeast-1",
    name: "Tokyo",
    country: "Japan",
    city: "Tokyo",
    region: "Asia Pacific",
    latitude: 35.6762,
    longitude: 139.6503,
    ip: "198.51.100.5",
    publicKey: "placeholder_public_key_ap_northeast",
    endpoint: "ap-northeast-1.vpn.example.com:51820",
    status: "online",
    load: 55,
    bandwidth: "1000 Mbps",
    users: 275,
    maxUsers: 500,
    protocol: "WireGuard",
    lastUpdated: new Date(),
  },
  {
    id: "ca-central-1",
    name: "Toronto",
    country: "Canada",
    city: "Toronto",
    region: "North America",
    latitude: 43.6532,
    longitude: -79.3832,
    ip: "198.51.100.6",
    publicKey: "placeholder_public_key_ca_central",
    endpoint: "ca-central-1.vpn.example.com:51820",
    status: "online",
    load: 32,
    bandwidth: "1000 Mbps",
    users: 160,
    maxUsers: 500,
    protocol: "WireGuard",
    lastUpdated: new Date(),
  },
  {
    id: "sa-east-1",
    name: "São Paulo",
    country: "Brazil",
    city: "São Paulo",
    region: "South America",
    latitude: -23.5505,
    longitude: -46.6333,
    ip: "198.51.100.7",
    publicKey: "placeholder_public_key_sa_east",
    endpoint: "sa-east-1.vpn.example.com:51820",
    status: "online",
    load: 48,
    bandwidth: "800 Mbps",
    users: 240,
    maxUsers: 500,
    protocol: "WireGuard",
    lastUpdated: new Date(),
  },
  {
    id: "au-southeast-1",
    name: "Sydney",
    country: "Australia",
    city: "Sydney",
    region: "Oceania",
    latitude: -33.8688,
    longitude: 151.2093,
    ip: "198.51.100.8",
    publicKey: "placeholder_public_key_au_southeast",
    endpoint: "au-southeast-1.vpn.example.com:51820",
    status: "online",
    load: 41,
    bandwidth: "800 Mbps",
    users: 205,
    maxUsers: 500,
    protocol: "WireGuard",
    lastUpdated: new Date(),
  },
];

export const users = [];

export const vpnConnections = [];

export const serverLogs = [];

// Helper functions
export function getServerById(id) {
  return vpnServers.find((s) => s.id === id);
}

export function getServersByRegion(region) {
  return vpnServers.filter((s) => s.region === region);
}

export function getServersByCountry(country) {
  return vpnServers.filter((s) => s.country === country);
}

export function getOnlineServers() {
  return vpnServers.filter((s) => s.status === "online");
}

export function getServerStats() {
  const totalServers = vpnServers.length;
  const onlineServers = vpnServers.filter((s) => s.status === "online").length;
  const totalUsers = vpnServers.reduce((sum, s) => sum + s.users, 0);
  const avgLoad = Math.round(vpnServers.reduce((sum, s) => sum + s.load, 0) / totalServers);

  return {
    totalServers,
    onlineServers,
    totalUsers,
    avgLoad,
    regions: [...new Set(vpnServers.map((s) => s.region))].length,
  };
}

export function logServerActivity(serverId, action, details) {
  serverLogs.push({
    timestamp: new Date(),
    serverId,
    action,
    details,
  });
}
