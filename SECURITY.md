# VPN Manager - Security Best Practices

This document outlines comprehensive security practices for deploying and operating the VPN Manager system.

## Table of Contents

1. [Infrastructure Security](#infrastructure-security)
2. [Application Security](#application-security)
3. [Data Protection](#data-protection)
4. [Network Security](#network-security)
5. [Monitoring & Incident Response](#monitoring--incident-response)
6. [Compliance](#compliance)

---

## Infrastructure Security

### Server Hardening

#### Operating System
```bash
# Keep system updated
sudo apt update && sudo apt upgrade -y

# Disable unnecessary services
sudo systemctl disable avahi-daemon
sudo systemctl disable cups
sudo systemctl disable isc-dhcp-server

# Remove unnecessary packages
sudo apt remove xserver-xorg* -y
sudo apt autoremove -y
```

#### Kernel Parameters
```bash
# Edit /etc/sysctl.conf
sudo nano /etc/sysctl.conf

# Add security parameters:
# Disable ICMP redirects
net.ipv4.conf.all.send_redirects = 0
net.ipv4.conf.default.send_redirects = 0

# Enable SYN cookies
net.ipv4.tcp_syncookies = 1

# Disable source packet routing
net.ipv4.conf.all.send_redirects = 0
net.ipv4.conf.all.accept_source_route = 0

# Enable IP spoofing protection
net.ipv4.conf.all.rp_filter = 1
net.ipv4.conf.default.rp_filter = 1

# Ignore ICMP ping requests
net.ipv4.icmp_echo_ignore_all = 1

# Apply changes
sudo sysctl -p
```

#### Firewall Configuration
```bash
# Enable UFW
sudo ufw enable

# Default policies
sudo ufw default deny incoming
sudo ufw default allow outgoing

# Allow SSH with rate limiting
sudo ufw limit 22/tcp

# Allow WireGuard
sudo ufw allow 51820/udp

# Allow API (internal only)
sudo ufw allow from 127.0.0.1 to any port 3001

# Allow HTTP/HTTPS
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# Verify rules
sudo ufw status numbered
```

### SSH Security

```bash
# Generate SSH keys (on your local machine)
ssh-keygen -t ed25519 -f ~/.ssh/vpn_server -C "vpn-admin"

# Copy public key to server
ssh-copy-id -i ~/.ssh/vpn_server.pub user@server.com

# SSH Configuration
sudo nano /etc/ssh/sshd_config

# Recommended settings:
Port 2222                          # Change default port
PermitRootLogin no                 # Disable root login
PasswordAuthentication no          # Disable password auth
PubkeyAuthentication yes           # Enable key auth
MaxAuthTries 3                     # Limit auth attempts
MaxSessions 5                      # Limit concurrent sessions
X11Forwarding no                   # Disable X11
PermitEmptyPasswords no            # No empty passwords
Protocol 2                         # SSH version 2 only
StrictModes yes                    # Check file permissions
IgnoreRhosts yes                   # Ignore .rhosts files
HostbasedAuthentication no         # Disable host-based auth
RhostsRSAAuthentication no         # Disable rhosts RSA
RSAAuthentication no               # Disable RSA auth
UsePAM yes                         # Enable PAM
AllowUsers vpn-admin               # Restrict users

# Restart SSH
sudo systemctl restart ssh
```

---

## Application Security

### Node.js Security

#### Dependencies
```bash
# Audit dependencies
npm audit

# Fix vulnerabilities
npm audit fix

# Update packages regularly
npm update

# Use exact versions in production
npm ci  # Instead of npm install
```

#### Environment Variables
```bash
# Never commit .env files
echo ".env" >> .gitignore

# Use strong secrets
JWT_SECRET=$(openssl rand -base64 32)

# Rotate secrets regularly
# Change JWT_SECRET every 90 days
```

#### Code Security
```javascript
// Input validation
import { body, validationResult } from 'express-validator';

app.post('/api/auth/login', [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 8 }),
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  // Process login
});

// SQL Injection prevention (if using SQL)
// Use parameterized queries
const query = 'SELECT * FROM users WHERE email = ?';
db.query(query, [email], (err, results) => {
  // Handle results
});

// Rate limiting
import rateLimit from 'express-rate-limit';

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP'
});

app.use('/api/auth/', limiter);
```

### API Security

#### CORS Configuration
```javascript
import cors from 'cors';

const corsOptions = {
  origin: process.env.CORS_ORIGIN || 'http://localhost:8000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
};

app.use(cors(corsOptions));
```

#### Security Headers
```javascript
// Helmet.js for security headers
import helmet from 'helmet';

app.use(helmet());

// Or manually:
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  res.setHeader('Content-Security-Policy', "default-src 'self'");
  next();
});
```

#### JWT Security
```javascript
// Use strong algorithms
const token = jwt.sign(
  { id: user.id, email: user.email },
  process.env.JWT_SECRET,
  { 
    algorithm: 'HS256',
    expiresIn: '7d'
  }
);

// Verify tokens
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.sendStatus(401);

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
}
```

---

## Data Protection

### Password Security

```javascript
import bcrypt from 'bcryptjs';

// Hash passwords with salt rounds
const hashedPassword = await bcrypt.hash(password, 10);

// Verify passwords
const isValid = await bcrypt.compare(password, hashedPassword);

// Never log or store plain passwords
// Never send passwords in responses
```

### Encryption

```javascript
import crypto from 'crypto';

// Encrypt sensitive data
function encrypt(text, secret) {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-cbc', Buffer.from(secret), iv);
  let encrypted = cipher.update(text);
  encrypted = Buffer.concat([encrypted, cipher.final()]);
  return iv.toString('hex') + ':' + encrypted.toString('hex');
}

// Decrypt
function decrypt(text, secret) {
  const parts = text.split(':');
  const iv = Buffer.from(parts.shift(), 'hex');
  const encrypted = Buffer.from(parts.join(':'), 'hex');
  const decipher = crypto.createDecipheriv('aes-256-cbc', Buffer.from(secret), iv);
  let decrypted = decipher.update(encrypted);
  decrypted = Buffer.concat([decrypted, decipher.final()]);
  return decrypted.toString();
}
```

### Database Security

```bash
# Use strong database passwords
# Minimum 16 characters, mix of upper/lower/numbers/symbols
PASSWORD=$(openssl rand -base64 32)

# Restrict database access
# Only allow connections from application server

# Enable encryption at rest
# Enable SSL/TLS for database connections

# Regular backups
sudo mysqldump -u root -p database_name > backup.sql

# Encrypt backups
gpg --symmetric backup.sql
```

---

## Network Security

### WireGuard Security

#### Key Management
```bash
# Generate strong keys
wg genkey | wg pubkey

# Rotate keys regularly (every 90 days)
# Revoke compromised keys immediately

# Store keys securely
sudo chmod 600 /etc/wireguard/privatekey

# Backup keys (encrypted)
sudo tar -czf keys.tar.gz /etc/wireguard/
gpg --symmetric keys.tar.gz
```

#### Network Configuration
```bash
# Isolate VPN traffic
# Use separate subnets for different regions

# Enable logging
# Monitor all connections

# Implement rate limiting
# Prevent abuse

# Use strong ciphers
# WireGuard uses Curve25519, ChaCha20-Poly1305 by default
```

### DDoS Protection

```bash
# Rate limiting at firewall level
sudo iptables -A INPUT -p udp --dport 51820 -m limit --limit 25/minute --limit-burst 100 -j ACCEPT
sudo iptables -A INPUT -p udp --dport 51820 -j DROP

# Use DDoS mitigation service
# Cloudflare, AWS Shield, or similar

# Monitor traffic patterns
# Alert on unusual activity
```

---

## Monitoring & Incident Response

### Logging

```bash
# Enable comprehensive logging
sudo journalctl -u wg-quick@wg0 -f

# Log API requests
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.path}`);
  next();
});

# Centralize logs
# Use ELK Stack, Splunk, or CloudWatch
```

### Monitoring

```bash
# Monitor system resources
top
htop
iotop

# Monitor network
nethogs
iftop
ss -tulpn

# Monitor WireGuard
watch -n 1 'sudo wg show'

# Set up alerts
# CPU usage > 80%
# Memory usage > 90%
# Disk usage > 85%
# High connection count
```

### Incident Response

#### Security Incident Checklist
- [ ] Isolate affected systems
- [ ] Preserve evidence and logs
- [ ] Notify relevant parties
- [ ] Assess scope and impact
- [ ] Implement containment measures
- [ ] Eradicate the threat
- [ ] Recover systems
- [ ] Document lessons learned

#### Breach Response
```bash
# Immediate actions
1. Revoke compromised credentials
2. Rotate all secrets
3. Review access logs
4. Notify affected users
5. Force password resets
6. Enable 2FA
7. Audit all accounts
8. Update security policies
```

---

## Compliance

### GDPR Compliance
- Obtain user consent before data collection
- Implement right to be forgotten
- Data portability features
- Privacy by design
- Data protection impact assessments

### HIPAA (if applicable)
- Encrypt all data in transit and at rest
- Implement access controls
- Maintain audit logs
- Business associate agreements
- Incident response procedures

### SOC 2 Compliance
- Access controls
- Change management
- Incident response
- Risk assessment
- Security monitoring

### Regular Audits
```bash
# Security audit checklist
- [ ] Review access logs
- [ ] Audit user accounts
- [ ] Check firewall rules
- [ ] Verify backups
- [ ] Test incident response
- [ ] Update security policies
- [ ] Review dependencies
- [ ] Penetration testing
- [ ] Compliance review
```

---

## Security Checklist

### Pre-Deployment
- [ ] All dependencies audited
- [ ] Environment variables configured
- [ ] Secrets rotated
- [ ] SSL/TLS certificates installed
- [ ] Firewall rules configured
- [ ] SSH hardened
- [ ] Database secured
- [ ] Backups tested
- [ ] Monitoring configured
- [ ] Incident response plan ready

### Post-Deployment
- [ ] Monitor logs daily
- [ ] Review access patterns
- [ ] Update dependencies monthly
- [ ] Rotate secrets quarterly
- [ ] Test backups monthly
- [ ] Security audit quarterly
- [ ] Penetration testing annually
- [ ] Compliance review annually

---

## Security Contact

For security issues:
- Email: security@vpn-manager.example.com
- PGP Key: [Your PGP Key]
- Responsible disclosure policy: [Link]

---

## References

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Node.js Security Best Practices](https://nodejs.org/en/docs/guides/security/)
- [WireGuard Security](https://www.wireguard.com/protocol/)
- [Linux Hardening](https://wiki.ubuntu.com/Security/Hardening)
- [NIST Cybersecurity Framework](https://www.nist.gov/cyberframework)

---

**Last Updated:** April 2026  
**Version:** 1.0
