import express from 'express';
import { UserService } from './services/user.service';
import { AuthService } from './services/auth.service';

const app = express();
const port = 3000;

// Middleware
app.use(express.json());

// Services
const userService = new UserService();
const authService = new AuthService();

// Routes
app.get('/api/users', (req, res) => {
  const users = userService.getAllUsers();
  res.json(users);
});

app.get('/api/users/:id', (req, res) => {
  const user = userService.getUserById(req.params.id);
  if (user) {
    res.json(user);
  } else {
    res.status(404).json({ error: 'User not found' });
  }
});

app.post('/api/users', (req, res) => {
  try {
    const user = userService.createUser(req.body);
    res.status(201).json(user);
  } catch (error) {
    res.status(400).json({ error: (error as Error).message });
  }
});

app.put('/api/users/:id', (req, res) => {
  try {
    const user = userService.updateUser(req.params.id, req.body);
    if (user) {
      res.json(user);
    } else {
      res.status(404).json({ error: 'User not found' });
    }
  } catch (error) {
    res.status(400).json({ error: (error as Error).message });
  }
});

app.delete('/api/users/:id', (req, res) => {
  const deleted = userService.deleteUser(req.params.id);
  if (deleted) {
    res.status(204).send();
  } else {
    res.status(404).json({ error: 'User not found' });
  }
});

// Auth routes
app.post('/api/auth/login', (req, res) => {
  try {
    const result = authService.login(req.body.email, req.body.password);
    res.json(result);
  } catch (error) {
    res.status(401).json({ error: (error as Error).message });
  }
});

app.post('/api/auth/register', (req, res) => {
  try {
    const result = authService.register(req.body);
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: (error as Error).message });
  }
});

app.listen(port, () => {
  console.log(`Demo app listening on port ${port}`);
  console.log('Coverage dashboard available at http://localhost:3002/dashboard');
});