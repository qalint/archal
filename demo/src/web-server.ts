import express, { Request, Response } from 'express';
import { UserService } from './services/user.service';
import { AuthService } from './services/auth.service';

const app = express();
const port = 3000;

// Middleware
app.use(express.json());

// CORS middleware for coverage API calls
app.use((req: Request, res: Response, next: Function) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
  next();
});

app.use(express.static('public'));

// Services
const userService = new UserService();
const authService = new AuthService();

// User Service Routes
app.get('/api/demo/users', (req: Request, res: Response) => {
  try {
    const users = userService.getAllUsers();
    res.json({ success: true, data: users });
  } catch (error) {
    res.json({ success: false, error: (error as Error).message });
  }
});

app.post('/api/demo/users', (req: Request, res: Response) => {
  try {
    const { name, email } = req.body;
    if (!name || !email) {
      throw new Error('Name and email are required');
    }
    const user = userService.createUser({ name, email });
    res.json({ success: true, data: user });
  } catch (error) {
    res.json({ success: false, error: (error as Error).message });
  }
});

app.get('/api/demo/users/:id', (req: Request, res: Response) => {
  try {
    const user = userService.getUserById(req.params.id);
    if (user) {
      res.json({ success: true, data: user });
    } else {
      res.json({ success: false, error: 'User not found' });
    }
  } catch (error) {
    res.json({ success: false, error: (error as Error).message });
  }
});

app.put('/api/demo/users/:id', (req: Request, res: Response) => {
  try {
    const { name, email } = req.body;
    if (!req.params.id) {
      throw new Error('User ID is required');
    }
    if (!name && !email) {
      throw new Error('At least one field (name or email) must be provided');
    }
    const user = userService.updateUser(req.params.id, { name, email });
    if (user) {
      res.json({ success: true, data: user });
    } else {
      res.json({ success: false, error: 'User not found' });
    }
  } catch (error) {
    res.json({ success: false, error: (error as Error).message });
  }
});

app.delete('/api/demo/users/:id', (req: Request, res: Response) => {
  try {
    const deleted = userService.deleteUser(req.params.id);
    if (deleted) {
      res.json({ success: true, message: 'User deleted' });
    } else {
      res.json({ success: false, error: 'User not found' });
    }
  } catch (error) {
    res.json({ success: false, error: (error as Error).message });
  }
});

// Auth Service Routes
app.post('/api/demo/auth/login', (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      throw new Error('Email and password are required');
    }
    const result = authService.login(email, password);
    res.json({ success: true, data: result });
  } catch (error) {
    res.json({ success: false, error: (error as Error).message });
  }
});

app.post('/api/demo/auth/register', (req: Request, res: Response) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      throw new Error('Name, email, and password are required');
    }
    const result = authService.register({ name, email, password });
    res.json({ success: true, data: result });
  } catch (error) {
    res.json({ success: false, error: (error as Error).message });
  }
});

app.listen(port, () => {
  console.log(`Demo web server running on http://localhost:${port}`);
  console.log('Coverage dashboard available at http://localhost:3002/dashboard');
});