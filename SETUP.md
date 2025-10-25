# HIGHGOAL - Kick.com Goal Tracker Setup

A minimalist, Apple-inspired OBS overlay that displays real-time progress for Kick.com subscriptions, gifted subs, and tips.

## Features

- Real-time updates via WebSocket
- Clean, minimalist Apple-style design
- Themed animations (Christmas, Halloween, Easter, New Year)
- Secure admin panel with auto-generated password
- Progress bar with smooth animations
- OBS Browser Source compatible
- Persistent data storage with Supabase

## Quick Start

### 1. Start the Server

```bash
npm start
```

The server will start on port 3000 and display your auto-generated admin password in the console. **Save this password securely!**

### 2. Access the Admin Panel

Open your browser and navigate to:
```
http://localhost:3000/admin
```

Log in with the admin password displayed in the console when you first started the server.

### 3. Configure Your Overlay

In the admin panel, you can:
- Set your goal amount
- Choose a seasonal theme
- Reset counters when needed
- View your webhook URL

### 4. Add to OBS

1. In OBS, add a new **Browser Source**
2. Set the URL to:
   ```
   http://localhost:3000/overlay
   ```
3. Set dimensions (recommended: 1920x1080)
4. Check "Shutdown source when not visible" for better performance

## Kick.com Events API Integration

### Webhook Setup

1. Get your webhook URL from the admin panel (bottom of the page)
2. Go to your Kick.com Events API settings
3. Add the webhook URL: `http://your-server:3000/api/webhook/kick`
4. The app will automatically process these events:
   - `channel.subscription.new` - New subscriptions ($5 added)
   - `channel.subscription.gifts` - Gifted subs (counter updated, $5 per gift)
   - `tip.created` - Tips (amount added to total)

### Event Examples

**New Subscription:**
```json
{
  "type": "channel.subscription.new",
  "broadcaster": {...},
  "subscriber": {...}
}
```

**Gifted Subscriptions:**
```json
{
  "type": "channel.subscription.gifts",
  "broadcaster": {...},
  "gifter": {...},
  "giftees": [
    {"username": "user1", "user_id": 123},
    {"username": "user2", "user_id": 456}
  ]
}
```

**Tip:**
```json
{
  "type": "tip.created",
  "amount": 10.50,
  "tipper": {...}
}
```

## Themes

Choose from four seasonal themes:

- **Christmas** 🎄 - Snowflakes and festive colors
- **Halloween** 🎃 - Pumpkins and spooky vibes
- **Easter** 🐣 - Eggs and spring pastels
- **New Year** 🎆 - Fireworks and celebration

Themes include subtle background animations and color schemes that maintain readability.

## Deployment

### Local Network

To access from other devices on your network:
1. Find your local IP address
2. Use `http://YOUR_IP:3000/overlay` in OBS

### Production Deployment

1. Deploy to any Node.js hosting service
2. Ensure environment variables are set (already configured in Supabase)
3. Update webhook URL in Kick.com settings
4. Use HTTPS URL in OBS for secure connection

## Troubleshooting

**Overlay not updating:**
- Check that WebSocket connection is established
- Verify webhook URL is correct in Kick.com settings
- Check browser console for errors

**Admin panel not loading:**
- Ensure server is running
- Check that you're using the correct password
- Clear browser cache and try again

**Theme not changing:**
- Refresh the overlay in OBS
- Check admin panel shows correct theme selected

## Technical Details

- Backend: Node.js + Express + WebSocket
- Database: Supabase (PostgreSQL)
- Frontend: Vanilla HTML/CSS/JavaScript
- Authentication: bcryptjs password hashing
- Real-time: WebSocket for live updates

## Support

The app automatically handles:
- Data persistence across restarts
- Secure password generation
- WebSocket reconnection
- Theme transitions
- Progress calculations

All data is stored in Supabase and survives server restarts.
