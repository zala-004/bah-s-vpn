# WireGuard VPN Server Setup Guide

This guide covers setting up WireGuard VPN servers with security best practices for production deployment.

## Table of Contents
1. [Prerequisites](#prerequisites)
2. [Server Setup](#server-setup)
3. [WireGuard Installation](#wireguard-installation)
4. [Configuration](#configuration)
5. [Security Hardening](#security-hardening)
6. [Monitoring & Maintenance](#monitoring--maintenance)

---

## Prerequisites

- Linux server (Ubuntu 20.04 LTS or later recommended)
- Root or sudo access
- Public IP address
- Firewall access to configure ports
- Basic Linux command-line knowledge

**Recommended Cloud Providers:**
- DigitalOcean
- AWS EC2
- Linode
- Vultr
- Hetzner

---

## Server Setup

### Step 1: Initial Server Configuration

```bash
# Update system packages
sudo apt update && sudo apt upgrade -y

# Install essential tools
sudo apt install -y curl wget git ufw net-tools

# Set hostname
sudo hostnamectl set-hostname vpn-server-us-east-1

# Configure timezone
sudo timedatectl set-timezone UTC
```

### Step 2: Configure Firewall

```bash
# Enable UFW firewall
sudo ufw enable

# Allow SSH (important!)
sudo ufw allow 22/tcp

# Allow WireGuard port (default 51820)
sudo ufw allow 51820/udp

# Allow HTTP/HTTPS for management
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# Verify rules
sudo ufw status verbose
```

### Step 3: Enable IP Forwarding

```bash
# Edit sysctl configuration
sudo nano /etc/sysctl.conf

# Uncomment or add these lines:
# net.ipv4.ip_forward=1
# net.ipv6.conf.all.forwarding=1

# Apply changes
sudo sysctl -p
```

---

## WireGuard Installation

### Step 1: Install WireGuard

```bash
# Add WireGuard repository (Ubuntu 20.04)
sudo apt install -y wireguard wireguard-tools

# For Ubuntu 18.04, add PPA first:
# sudo add-apt-repository ppa:wireguard/wireguard
# sudo apt update
# sudo apt install -y wireguard wireguard-tools

# Verify installation
wg --version
```

### Step 2: Generate Keys

```bash
# Create WireGuard directory
sudo mkdir -p /etc/wireguard
cd /etc/wireguard

# Generate server private key
sudo wg genkey | sudo tee privatekey | wg pubkey | sudo tee publickey

# Generate client private key
sudo wg genkey | sudo tee client_privatekey | wg pubkey | sudo tee client_publickey

# Set proper permissions
sudo chmod 600 privatekey client_privatekey
sudo chmod 644 publickey client_publickey

# Display keys for reference
echo "Server Private Key:"
sudo cat privatekey
echo "Server Public Key:"
sudo cat publickey
echo "Client Private Key:"
sudo cat client_privatekey
echo "Client Public Key:"
sudo cat client_publickey
```

---

## Configuration

### Step 1: Create Server Configuration

```bash
# Create wg0.conf
sudo nano /etc/wireguard/wg0.conf
```

**Add the following configuration:**

```ini
[Interface]
# Server IP address (private network)
Address = 10.0.0.1/24
ListenPort = 51820
PrivateKey = <SERVER_PRIVATE_KEY>

# Enable IP masquerading for client traffic
PostUp = iptables -A FORWARD -i %i -j ACCEPT; iptables -A FORWARD -o %i -j ACCEPT; iptables -t nat -A POSTROUTING -o eth0 -j MASQUERADE
PostDown = iptables -D FORWARD -i %i -j ACCEPT; iptables -D FORWARD -o %i -j ACCEPT; iptables -t nat -D POSTROUTING -o eth0 -j MASQUERADE

# Client peer configuration
[Peer]
# Client public key
PublicKey = <CLIENT_PUBLIC_KEY>
# Assign client IP
AllowedIPs = 10.0.0.2/32
```

**Set permissions:**

```bash
sudo chmod 600 /etc/wireguard/wg0.conf
```

### Step 2: Enable WireGuard Interface

```bash
# Bring up WireGuard interface
sudo wg-quick up wg0

# Enable on boot
sudo systemctl enable wg-quick@wg0

# Check status
sudo wg show

# Verify interface is running
ip addr show wg0
```

### Step 3: Create Client Configuration

```bash
# Create client config file
sudo nano /etc/wireguard/client.conf
```

**Add the following:**

```ini
[Interface]
PrivateKey = <CLIENT_PRIVATE_KEY>
Address = 10.0.0.2/32
DNS = 8.8.8.8, 8.8.4.4

[Peer]
PublicKey = <SERVER_PUBLIC_KEY>
Endpoint = <SERVER_PUBLIC_IP>:51820
AllowedIPs = 0.0.0.0/0
PersistentKeepalive = 25
```

---

## Security Hardening

### 1. Firewall Rules

```bash
# Drop invalid packets
sudo ufw default deny incoming
sudo ufw default allow outgoing

# Rate limiting on SSH
sudo ufw limit 22/tcp

# Allow only necessary ports
sudo ufw allow 51820/udp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
```

### 2. Disable Unnecessary Services

```bash
# Disable IPv6 if not needed
echo "net.ipv6.conf.all.disable_ipv6 = 1" | sudo tee -a /etc/sysctl.conf
sudo sysctl -p

# Disable unnecessary daemons
sudo systemctl disable avahi-daemon
sudo systemctl disable cups
```

### 3. SSH Hardening

```bash
# Edit SSH configuration
sudo nano /etc/ssh/sshd_config

# Recommended settings:
# Port 2222  (change default port)
# PermitRootLogin no
# PasswordAuthentication no
# PubkeyAuthentication yes
# MaxAuthTries 3
# MaxSessions 5

# Restart SSH
sudo systemctl restart ssh
```

### 4. Enable Automatic Security Updates

```bash
# Install unattended-upgrades
sudo apt install -y unattended-upgrades

# Enable automatic updates
sudo dpkg-reconfigure -plow unattended-upgrades
```

### 5. Configure Fail2Ban

```bash
# Install Fail2Ban
sudo apt install -y fail2ban

# Create local configuration
sudo nano /etc/fail2ban/jail.local

# Add:
[DEFAULT]
bantime = 3600
findtime = 600
maxretry = 5

[sshd]
enabled = true

# Start Fail2Ban
sudo systemctl enable fail2ban
sudo systemctl start fail2ban
```

### 6. Enable Logging

```bash
# Enable WireGuard logging
sudo modprobe wireguard
echo "module wireguard +p" | sudo tee /etc/modprobe.d/wireguard.conf

# View WireGuard logs
sudo journalctl -u wg-quick@wg0 -f
```

### 7. SSL/TLS for Management Interface

```bash
# Install Certbot
sudo apt install -y certbot python3-certbot-nginx

# Obtain certificate (if using domain)
sudo certbot certonly --standalone -d vpn.example.com

# Auto-renew certificates
sudo systemctl enable certbot.timer
```

---

## Monitoring & Maintenance

### Monitor WireGuard Status

```bash
# View active connections
sudo wg show

# View detailed statistics
sudo wg show all dump

# Monitor in real-time
watch -n 1 'sudo wg show'
```

### Backup Configuration

```bash
# Backup WireGuard config
sudo tar -czf wireguard-backup.tar.gz /etc/wireguard/

# Backup to secure location
sudo cp wireguard-backup.tar.gz /root/backups/
```

### Add New Clients

```bash
# Generate new client keys
wg genkey | tee client2_privatekey | wg pubkey > client2_publickey

# Add peer to server config
sudo nano /etc/wireguard/wg0.conf

# Add new [Peer] section:
[Peer]
PublicKey = <NEW_CLIENT_PUBLIC_KEY>
AllowedIPs = 10.0.0.3/32

# Reload configuration
sudo wg syncconf wg0 <(wg-quick strip wg0)
```

### Performance Tuning

```bash
# Increase UDP buffer sizes
sudo sysctl -w net.core.rmem_max=134217728
sudo sysctl -w net.core.wmem_max=134217728
sudo sysctl -w net.ipv4.udp_mem="67108864 134217728 268435456"

# Persist changes
echo "net.core.rmem_max=134217728" | sudo tee -a /etc/sysctl.conf
echo "net.core.wmem_max=134217728" | sudo tee -a /etc/sysctl.conf
sudo sysctl -p
```

---

## Troubleshooting

### Check if WireGuard is running

```bash
sudo systemctl status wg-quick@wg0
sudo wg show
```

### Test connectivity

```bash
# From client
ping 10.0.0.1

# Check routing
ip route show

# Test DNS
nslookup google.com
```

### View logs

```bash
sudo journalctl -u wg-quick@wg0 -n 50
sudo dmesg | grep -i wireguard
```

### Common Issues

**Issue: Client can't connect**
- Verify firewall allows UDP 51820
- Check server public IP is correct
- Verify client config has correct server public key

**Issue: No internet access through VPN**
- Check IP forwarding is enabled: `cat /etc/sysctl.conf | grep ip_forward`
- Verify iptables rules: `sudo iptables -L -n`
- Check DNS settings in client config

**Issue: Slow performance**
- Check server load: `top`
- Monitor bandwidth: `nethogs`
- Check for packet loss: `ping -c 100 server_ip`

---

## Deployment Checklist

- [ ] Server OS installed and updated
- [ ] Firewall configured
- [ ] IP forwarding enabled
- [ ] WireGuard installed
- [ ] Server keys generated
- [ ] Server config created
- [ ] Client keys generated
- [ ] Client config created
- [ ] SSH hardened
- [ ] Fail2Ban installed
- [ ] Automatic updates enabled
- [ ] Backups configured
- [ ] Monitoring set up
- [ ] Documentation updated
- [ ] Tested client connection
- [ ] Performance tested

---

## Security Best Practices Summary

1. **Keep systems updated** - Regular security patches
2. **Use strong keys** - WireGuard uses modern cryptography
3. **Restrict access** - Firewall rules and SSH hardening
4. **Monitor activity** - Enable logging and alerts
5. **Regular backups** - Backup configurations
6. **Change default ports** - Use non-standard SSH port
7. **Disable root login** - Use sudo instead
8. **Use SSH keys** - No password authentication
9. **Enable 2FA** - For admin access
10. **Regular audits** - Review logs and access

---

## Additional Resources

- [WireGuard Official Documentation](https://www.wireguard.com/)
- [WireGuard Installation Guide](https://www.wireguard.com/install/)
- [Linux Security Hardening](https://wiki.ubuntu.com/Security/Hardening)
- [OWASP Security Guidelines](https://owasp.org/)

---

**Last Updated:** April 2026
**Version:** 1.0
