import express from "express";
import cors from "cors";
import { v4 as uuidv4 } from "uuid";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import {
  vpnServers,
  users,
  vpnConnections,
  getServerById,
  getServersByRegion,
  getOnlineServers,
  getServerStats,
  logServerActivity,
} from "./models.js";

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key-change-in-production";

// Middleware
app.use(cors());
app.use(express.json());

// Security middleware
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("X-XSS-Protection", "1; mode=block");
  res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  next();
});

// Authentication middleware
function authenticateToken(req, res, next) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ error: "Access token required" });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: "Invalid or expired token" });
    }
    req.user = user;
    next();
  });
}

// ===== PUBLIC ENDPOINTS =====

// Get all VPN servers with location data
app.get("/api/servers", (req, res) => {
  try {
    const servers = getOnlineServers();
    res.json({
      success: true,
      count: servers.length,
      data: servers.map((s) => ({
        id: s.id,
        name: s.name,
        country: s.country,
        city: s.city,
        region: s.region,
        latitude: s.latitude,
        longitude: s.longitude,
        status: s.status,
        load: s.load,
        bandwidth: s.bandwidth,
        users: s.users,
        maxUsers: s.maxUsers,
        protocol: s.protocol,
      })),
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch servers" });
  }
});

// Get server by ID
app.get("/api/servers/:id", (req, res) => {
  try {
    const server = getServerById(req.params.id);
    if (!server) {
      return res.status(404).json({ error: "Server not found" });
    }
    res.json({ success: true, data: server });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch server" });
  }
});

// Get servers by region
app.get("/api/servers/region/:region", (req, res) => {
  try {
    const servers = getServersByRegion(req.params.region);
    res.json({
      success: true,
      region: req.params.region,
      count: servers.length,
      data: servers,
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch servers by region" });
  }
});

// Get VPN statistics
app.get("/api/stats", (req, res) => {
  try {
    const stats = getServerStats();
    res.json({ success: true, data: stats });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch statistics" });
  }
});

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "healthy", timestamp: new Date() });
});

// ===== AUTHENTICATION ENDPOINTS =====

// Register user
app.post("/api/auth/register", async (req, res) => {
  try {
    const { email, password, name } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password required" });
    }

    // Check if user exists
    if (users.find((u) => u.email === email)) {
      return res.status(409).json({ error: "User already exists" });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = {
      id: uuidv4(),
      email,
      password: hashedPassword,
      name: name || email,
      createdAt: new Date(),
      plan: "free",
    };

    users.push(newUser);

    const token = jwt.sign({ id: newUser.id, email: newUser.email }, JWT_SECRET, {
      expiresIn: "7d",
    });

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      token,
      user: { id: newUser.id, email: newUser.email, name: newUser.name },
    });
  } catch (error) {
    res.status(500).json({ error: "Registration failed" });
  }
});

// Login user
app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password required" });
    }

    const user = users.find((u) => u.email === email);
    if (!user) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, {
      expiresIn: "7d",
    });

    res.json({
      success: true,
      token,
      user: { id: user.id, email: user.email, name: user.name, plan: user.plan },
    });
  } catch (error) {
    res.status(500).json({ error: "Login failed" });
  }
});

// ===== PROTECTED ENDPOINTS =====

// Get user profile
app.get("/api/user/profile", authenticateToken, (req, res) => {
  try {
    const user = users.find((u) => u.id === req.user.id);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json({
      success: true,
      data: {
        id: user.id,
        email: user.email,
        name: user.name,
        plan: user.plan,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch profile" });
  }
});

// Get user's VPN connections
app.get("/api/user/connections", authenticateToken, (req, res) => {
  try {
    const userConnections = vpnConnections.filter((c) => c.userId === req.user.id);
    res.json({
      success: true,
      count: userConnections.length,
      data: userConnections,
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch connections" });
  }
});

// Create VPN connection
app.post("/api/user/connections", authenticateToken, (req, res) => {
  try {
    const { serverId, deviceName } = req.body;

    if (!serverId) {
      return res.status(400).json({ error: "Server ID required" });
    }

    const server = getServerById(serverId);
    if (!server) {
      return res.status(404).json({ error: "Server not found" });
    }

    const connection = {
      id: uuidv4(),
      userId: req.user.id,
      serverId,
      deviceName: deviceName || "Default Device",
      status: "connected",
      createdAt: new Date(),
      connectedAt: new Date(),
      dataUsed: 0,
      ipAddress: `10.0.0.${Math.floor(Math.random() * 254) + 1}`,
    };

    vpnConnections.push(connection);
    logServerActivity(serverId, "user_connected", { userId: req.user.id });

    res.status(201).json({
      success: true,
      message: "VPN connection created",
      data: connection,
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to create connection" });
  }
});

// Disconnect VPN
app.post("/api/user/connections/:id/disconnect", authenticateToken, (req, res) => {
  try {
    const connection = vpnConnections.find(
      (c) => c.id === req.params.id && c.userId === req.user.id
    );

    if (!connection) {
      return res.status(404).json({ error: "Connection not found" });
    }

    connection.status = "disconnected";
    connection.disconnectedAt = new Date();

    logServerActivity(connection.serverId, "user_disconnected", {
      userId: req.user.id,
    });

    res.json({
      success: true,
      message: "VPN disconnected",
      data: connection,
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to disconnect" });
  }
});

// Get WireGuard configuration
app.get("/api/wireguard/config/:serverId", authenticateToken, (req, res) => {
  try {
    const server = getServerById(req.params.serverId);
    if (!server) {
      return res.status(404).json({ error: "Server not found" });
    }

    const config = `[Interface]
PrivateKey = [YOUR_PRIVATE_KEY_HERE]
Address = 10.0.0.2/32
DNS = 8.8.8.8, 8.8.4.4

[Peer]
PublicKey = ${server.publicKey}
Endpoint = ${server.endpoint}
AllowedIPs = 0.0.0.0/0
PersistentKeepalive = 25`;

    res.json({
      success: true,
      serverId: req.params.serverId,
      serverName: server.name,
      config,
      instructions:
        "Save this configuration to a .conf file and import it into your WireGuard client",
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to generate configuration" });
  }
});

// Error handling
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

app.listen(PORT, () => {
  console.log(`VPN Manager API running on http://localhost:${PORT}`);
  console.log("Available endpoints:");
  console.log("  GET  /api/servers - List all VPN servers");
  console.log("  GET  /api/servers/:id - Get server details");
  console.log("  GET  /api/servers/region/:region - Get servers by region");
  console.log("  GET  /api/stats - Get VPN statistics");
  console.log("  POST /api/auth/register - Register new user");
  console.log("  POST /api/auth/login - Login user");
  console.log("  GET  /api/user/profile - Get user profile (protected)");
  console.log("  GET  /api/user/connections - Get user connections (protected)");
  console.log("  POST /api/user/connections - Create VPN connection (protected)");
});
