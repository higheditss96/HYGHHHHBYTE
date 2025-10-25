const express = require('express');
const { WebSocketServer } = require('ws');
const { createClient } = require('@supabase/supabase-js');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

app.use(express.json());
app.use(express.static('public'));

const server = app.listen(PORT, async () => {
  await initializeApp();
  console.log(`HIGHGOAL server running on http://localhost:${PORT}`);
  console.log(`Overlay: http://localhost:${PORT}/overlay`);
  console.log(`Admin: http://localhost:${PORT}/admin`);
});

const wss = new WebSocketServer({ server });

const clients = new Set();

wss.on('connection', (ws) => {
  clients.add(ws);

  sendCurrentData(ws);

  ws.on('close', () => {
    clients.delete(ws);
  });
});

async function initializeApp() {
  const { data: configData } = await supabase
    .from('admin_config')
    .select('*')
    .maybeSingle();

  if (!configData) {
    const adminPassword = generateSecurePassword();
    const hashedPassword = await bcrypt.hash(adminPassword, 10);

    await supabase
      .from('admin_config')
      .insert({
        admin_password_hash: hashedPassword,
        webhook_secret: crypto.randomBytes(32).toString('hex')
      });

    console.log('\n========================================');
    console.log('ADMIN PASSWORD:', adminPassword);
    console.log('Save this password securely!');
    console.log('========================================\n');
  }

  const { data: goalData } = await supabase
    .from('goal_data')
    .select('*')
    .maybeSingle();

  if (!goalData) {
    await supabase
      .from('goal_data')
      .insert({
        total_amount: 0,
        gifted_count: 0,
        goal_amount: 100,
        theme: 'christmas'
      });
  }
}

function generateSecurePassword() {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
  let password = '';
  for (let i = 0; i < 16; i++) {
    password += chars[crypto.randomInt(0, chars.length)];
  }
  return password;
}

async function sendCurrentData(ws) {
  const { data } = await supabase
    .from('goal_data')
    .select('*')
    .single();

  if (data && ws.readyState === 1) {
    ws.send(JSON.stringify(data));
  }
}

function broadcastUpdate(data) {
  const message = JSON.stringify(data);
  clients.forEach(client => {
    if (client.readyState === 1) {
      client.send(message);
    }
  });
}

app.get('/api/goal', async (req, res) => {
  const { data, error } = await supabase
    .from('goal_data')
    .select('*')
    .single();

  if (error) {
    return res.status(500).json({ error: error.message });
  }

  res.json(data);
});

app.post('/api/webhook/kick', async (req, res) => {
  const event = req.body;

  if (!event || !event.type) {
    return res.status(400).json({ error: 'Invalid event' });
  }

  try {
    const { data: currentData } = await supabase
      .from('goal_data')
      .select('*')
      .single();

    let updates = {};

    switch (event.type) {
      case 'channel.subscription.new':
        updates.total_amount = parseFloat(currentData.total_amount) + 5;
        break;

      case 'channel.subscription.gifts':
        const giftCount = event.giftees?.length || 1;
        updates.gifted_count = currentData.gifted_count + giftCount;
        updates.total_amount = parseFloat(currentData.total_amount) + (giftCount * 5);
        break;

      case 'tip.created':
        const tipAmount = parseFloat(event.amount || 0);
        updates.total_amount = parseFloat(currentData.total_amount) + tipAmount;
        break;
    }

    if (Object.keys(updates).length > 0) {
      updates.updated_at = new Date().toISOString();

      const { data: updatedData } = await supabase
        .from('goal_data')
        .update(updates)
        .eq('id', currentData.id)
        .select()
        .single();

      broadcastUpdate(updatedData);
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Webhook error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/admin/login', async (req, res) => {
  const { password } = req.body;

  const { data: config } = await supabase
    .from('admin_config')
    .select('admin_password_hash')
    .single();

  if (!config) {
    return res.status(500).json({ error: 'Configuration error' });
  }

  const isValid = await bcrypt.compare(password, config.admin_password_hash);

  if (isValid) {
    const token = crypto.randomBytes(32).toString('hex');
    res.json({ success: true, token });
  } else {
    res.status(401).json({ error: 'Invalid password' });
  }
});

app.post('/api/admin/update', async (req, res) => {
  const { goal_amount, theme } = req.body;

  const { data: currentData } = await supabase
    .from('goal_data')
    .select('*')
    .single();

  const updates = {
    updated_at: new Date().toISOString()
  };

  if (goal_amount !== undefined) {
    updates.goal_amount = parseFloat(goal_amount);
  }

  if (theme !== undefined) {
    updates.theme = theme;
  }

  const { data: updatedData } = await supabase
    .from('goal_data')
    .update(updates)
    .eq('id', currentData.id)
    .select()
    .single();

  broadcastUpdate(updatedData);

  res.json({ success: true, data: updatedData });
});

app.post('/api/admin/reset', async (req, res) => {
  const { data: currentData } = await supabase
    .from('goal_data')
    .select('*')
    .single();

  const { data: updatedData } = await supabase
    .from('goal_data')
    .update({
      total_amount: 0,
      gifted_count: 0,
      updated_at: new Date().toISOString()
    })
    .eq('id', currentData.id)
    .select()
    .single();

  broadcastUpdate(updatedData);

  res.json({ success: true, data: updatedData });
});

app.get('/overlay', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'overlay.html'));
});

app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});
