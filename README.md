# VPN Manager - Global VPN Server Management System

A comprehensive VPN management platform with WireGuard integration, featuring a web dashboard for viewing global server locations, user authentication, and security-hardened infrastructure.

## Features

### 🌍 Global Server Network
- **8+ Global Locations** - US, EU, Asia Pacific, Canada, Brazil, Australia
- **Real-time Server Status** - Live load, bandwidth, and user count
- **Interactive Map** - Leaflet-based world map with server locations
- **Server Filtering** - Filter by region, country, or load

### 🔐 Security Features
- **WireGuard Protocol** - Modern, fast, and secure VPN protocol
- **JWT Authentication** - Secure token-based user authentication
- **Password Hashing** - bcryptjs for secure password storage
- **Security Headers** - HSTS, X-Frame-Options, CSP, etc.
- **CORS Protection** - Configurable cross-origin requests
- **Rate Limiting** - Prevent brute force attacks
- **Firewall Hardening** - UFW configuration guide included

### 📊 Dashboard Features
- **Server Statistics** - Total servers, online count, user metrics
- **Connection Management** - Create and manage VPN connections
- **User Profiles** - Account management and settings
- **WireGuard Config** - Auto-generated client configurations
- **Connection History** - Track VPN usage

### 🛠️ Backend Infrastructure
- **Express.js API** - RESTful API for VPN management
- **In-Memory Database** - Ready to integrate with MongoDB/PostgreSQL
- **User Management** - Registration, login, profile management
- **Server Management** - Dynamic server configuration
- **Activity Logging** - Track all VPN activities

---

## Project Structure

```
vpn-manager/
├── server/
│   ├── index.js           # Express server & API endpoints
│   └── models.js          # Data models & database
├── public/
│   └── index.html         # Web dashboard
├── WIREGUARD_SETUP.md     # WireGuard installation guide
├── SECURITY.md            # Security best practices
├── package.json           # Dependencies
└── README.md              # This file
```

---

## Quick Start

### Prerequisites
- Node.js 14+ and npm
- Linux server for WireGuard deployment
- Basic knowledge of VPN concepts

### Installation

1. **Clone or download the project**
```bash
cd vpn-manager
```

2. **Install dependencies**
```bash
npm install
```

3. **Start the development server**
```bash
npm run dev
```

The API will be available at `http://localhost:3001`

4. **Open the web dashboard**
```bash
# In another terminal, serve the public folder
cd public
python3 -m http.server 8000
```

Visit `http://localhost:8000` in your browser

---

## API Endpoints

### Public Endpoints

#### Get All Servers
```
GET /api/servers
```
Returns list of all online VPN servers with location and load data.

**Response:**
```json
{
  "success": true,
  "count": 8,
  "data": [
    {
      "id": "us-east-1",
      "name": "New York",
      "country": "United States",
      "city": "New York",
      "latitude": 40.7128,
      "longitude": -74.0060,
      "status": "online",
      "load": 45,
      "bandwidth": "1000 Mbps",
      "users": 234,
      "maxUsers": 500
    }
  ]
}
```

#### Get Server by ID
```
GET /api/servers/:id
```

#### Get Servers by Region
```
GET /api/servers/region/:region
```

#### Get Statistics
```
GET /api/stats
```

### Authentication Endpoints

#### Register User
```
POST /api/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "securepassword",
  "name": "John Doe"
}
```

#### Login User
```
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "securepassword"
}
```

### Protected Endpoints (Require JWT Token)

#### Get User Profile
```
GET /api/user/profile
Authorization: Bearer <token>
```

#### Get User Connections
```
GET /api/user/connections
Authorization: Bearer <token>
```

#### Create VPN Connection
```
POST /api/user/connections
Authorization: Bearer <token>
Content-Type: application/json

{
  "serverId": "us-east-1",
  "deviceName": "My Laptop"
}
```

#### Get WireGuard Configuration
```
GET /api/wireguard/config/:serverId
Authorization: Bearer <token>
```

---

## Deployment

### Option 1: DigitalOcean App Platform

1. Push code to GitHub
2. Connect GitHub repo to DigitalOcean
3. Create new App from GitHub
4. Set environment variables
5. Deploy

### Option 2: Docker Deployment

```dockerfile
FROM node:16-alpine

WORKDIR /app
COPY package*.json ./
RUN npm install --production

COPY . .

EXPOSE 3001
CMD ["npm", "start"]
```

Build and run:
```bash
docker build -t vpn-manager .
docker run -p 3001:3001 vpn-manager
```

### Option 3: Manual Server Deployment

```bash
# SSH into your server
ssh user@your-server.com

# Clone repository
git clone https://github.com/yourusername/vpn-manager.git
cd vpn-manager

# Install dependencies
npm install

# Set environment variables
export JWT_SECRET="your-secret-key"
export NODE_ENV="production"

# Start server
npm start
```

---

## WireGuard Server Setup

For detailed WireGuard installation and configuration:

**See: [WIREGUARD_SETUP.md](./WIREGUARD_SETUP.md)**

Quick summary:
```bash
# Install WireGuard
sudo apt install wireguard wireguard-tools

# Generate keys
wg genkey | tee privatekey | wg pubkey > publickey

# Create configuration
sudo nano /etc/wireguard/wg0.conf

# Start WireGuard
sudo wg-quick up wg0
```

---

## Security Best Practices

### 1. Environment Variables
Never commit sensitive data. Use `.env` file:
```bash
JWT_SECRET=your-secret-key-here
NODE_ENV=production
PORT=3001
```

### 2. HTTPS/TLS
Always use HTTPS in production:
```bash
# Using Let's Encrypt
sudo certbot certonly --standalone -d vpn.example.com
```

### 3. Firewall Rules
```bash
sudo ufw allow 22/tcp      # SSH
sudo ufw allow 51820/udp   # WireGuard
sudo ufw allow 3001/tcp    # API (internal only)
```

### 4. Database Security
- Use strong passwords
- Enable encryption at rest
- Regular backups
- Restrict access to localhost only

### 5. API Security
- Rate limiting on auth endpoints
- CORS configured for specific origins
- Security headers enabled
- Input validation on all endpoints

### 6. User Security
- Enforce strong passwords
- Implement 2FA for admin accounts
- Session timeout after inactivity
- Audit logging for all activities

---

## Configuration

### Environment Variables

```bash
# Server
PORT=3001
NODE_ENV=development

# JWT
JWT_SECRET=your-secret-key-change-in-production

# Database (when integrated)
DATABASE_URL=mongodb://localhost:27017/vpn-manager

# CORS
CORS_ORIGIN=http://localhost:8000

# WireGuard
WG_INTERFACE=wg0
WG_PORT=51820
WG_SUBNET=10.0.0.0/24
```

### Modifying Server Locations

Edit `server/models.js` to add/remove servers:

```javascript
export const vpnServers = [
  {
    id: "custom-location",
    name: "Custom City",
    country: "Country Name",
    city: "City Name",
    region: "Region",
    latitude: 0.0,
    longitude: 0.0,
    ip: "1.2.3.4",
    // ... other fields
  }
];
```

---

## Monitoring & Maintenance

### Monitor Server Health
```bash
# Check API status
curl http://localhost:3001/api/health

# View logs
npm run dev  # Shows real-time logs

# Monitor WireGuard
sudo wg show
```

### Database Backup
```bash
# Backup configuration
tar -czf vpn-backup.tar.gz server/ public/

# Backup WireGuard keys
sudo tar -czf wireguard-backup.tar.gz /etc/wireguard/
```

### Update Dependencies
```bash
npm update
npm audit fix
```

---

## Troubleshooting

### API Not Responding
```bash
# Check if server is running
ps aux | grep node

# Check port usage
lsof -i :3001

# Restart server
npm run dev
```

### WireGuard Connection Issues
```bash
# Check WireGuard status
sudo wg show

# View logs
sudo journalctl -u wg-quick@wg0 -f

# Restart WireGuard
sudo wg-quick down wg0
sudo wg-quick up wg0
```

### CORS Errors
- Check CORS_ORIGIN environment variable
- Verify frontend URL matches configuration
- Check browser console for specific errors

---

## Performance Optimization

### Backend Optimization
- Use connection pooling for database
- Implement caching for server list
- Add pagination for large datasets
- Use compression middleware

### Frontend Optimization
- Lazy load map tiles
- Cache API responses
- Minify JavaScript/CSS
- Use CDN for static assets

### WireGuard Optimization
- Tune UDP buffer sizes
- Enable connection tracking
- Optimize MTU settings
- Monitor bandwidth usage

---

## Future Enhancements

- [ ] Mobile app (iOS/Android)
- [ ] Advanced analytics dashboard
- [ ] Automatic server failover
- [ ] DDoS protection
- [ ] Kill switch feature
- [ ] Split tunneling
- [ ] Ad-blocking integration
- [ ] Multi-hop connections
- [ ] Payment integration
- [ ] API rate limiting dashboard

---

## Contributing

Contributions are welcome! Please:
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

---

## License

MIT License - See LICENSE file for details

---

## Support

For issues and questions:
- GitHub Issues: [Create an issue](https://github.com/yourusername/vpn-manager/issues)
- Documentation: [WIREGUARD_SETUP.md](./WIREGUARD_SETUP.md)
- Security: [SECURITY.md](./SECURITY.md)

---

## Disclaimer

This VPN management system is provided for educational and legitimate use only. Users are responsible for complying with all applicable laws and regulations in their jurisdiction. The developers are not responsible for misuse of this software.

---

**Version:** 1.0.0  
**Last Updated:** April 2026  
**Maintainer:** VPN Manager Team
