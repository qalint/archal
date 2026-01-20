interface User {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
}

export class UserService {
  private users: Map<string, User> = new Map();

  getAllUsers(): User[] {
    return Array.from(this.users.values());
  }

  getUserById(id: string): User | null {
    return this.users.get(id) || null;
  }

  createUser(userData: { name: string; email: string }): User {
    this.validateUserData(userData);

    const id = this.generateId();
    const user: User = {
      id,
      name: userData.name,
      email: userData.email,
      createdAt: new Date()
    };

    this.users.set(id, user);
    return user;
  }

  updateUser(id: string, userData: Partial<{ name: string; email: string }>): User | null {
    const existingUser = this.users.get(id);
    if (!existingUser) {
      return null;
    }

    if (userData.name !== undefined) {
      existingUser.name = userData.name;
    }
    if (userData.email !== undefined) {
      this.validateEmail(userData.email);
      existingUser.email = userData.email;
    }

    return existingUser;
  }

  deleteUser(id: string): boolean {
    return this.users.delete(id);
  }

  private validateUserData(userData: { name: string; email: string }): void {
    if (!userData.name || userData.name.trim().length === 0) {
      throw new Error('Name is required');
    }
    if (!userData.email || !this.validateEmail(userData.email)) {
      throw new Error('Valid email is required');
    }
  }

  private validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  private generateId(): string {
    return Date.now().toString() + Math.random().toString(36).substr(2, 9);
  }

  // This function should never be called in normal usage - for testing dead code detection
  private unusedFunction(): void {
    console.log('This function is never called');
  }

  // Another unused function
  private anotherUnusedFunction(): void {
    const result = Math.random() * 100;
    return;
  }
}