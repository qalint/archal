interface AuthResult {
  token: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
}

export class AuthService {
  private users: Map<string, { id: string; name: string; email: string; password: string }> = new Map();

  login(email: string, password: string): AuthResult {
    const user = this.findUserByEmail(email);
    if (!user) {
      throw new Error('User not found');
    }

    if (!this.verifyPassword(password, user.password)) {
      throw new Error('Invalid password');
    }

    return {
      token: this.generateToken(),
      user: {
        id: user.id,
        name: user.name,
        email: user.email
      }
    };
  }

  register(userData: { name: string; email: string; password: string }): AuthResult {
    this.validateRegistrationData(userData);

    if (this.findUserByEmail(userData.email)) {
      throw new Error('User already exists');
    }

    const id = this.generateId();
    const user = {
      id,
      name: userData.name,
      email: userData.email,
      password: this.hashPassword(userData.password)
    };

    this.users.set(userData.email, user);

    return {
      token: this.generateToken(),
      user: {
        id: user.id,
        name: user.name,
        email: user.email
      }
    };
  }

  private findUserByEmail(email: string) {
    return this.users.get(email);
  }

  private validateRegistrationData(userData: { name: string; email: string; password: string }): void {
    if (!userData.name || userData.name.trim().length === 0) {
      throw new Error('Name is required');
    }
    if (!userData.email || !this.validateEmail(userData.email)) {
      throw new Error('Valid email is required');
    }
    if (!userData.password || userData.password.length < 6) {
      throw new Error('Password must be at least 6 characters');
    }
  }

  private validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  private hashPassword(password: string): string {
    // Simple hash for demo - in real app use bcrypt
    return Buffer.from(password).toString('base64');
  }

  private verifyPassword(password: string, hashedPassword: string): boolean {
    return this.hashPassword(password) === hashedPassword;
  }

  private generateToken(): string {
    return 'demo-token-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
  }

  private generateId(): string {
    return Date.now().toString() + Math.random().toString(36).substr(2, 9);
  }

  // Dead code function - should not be called
  private unusedAuthFunction(): void {
    const secret = 'super-secret-key';
    console.log('Auth function that is never used');
  }
}