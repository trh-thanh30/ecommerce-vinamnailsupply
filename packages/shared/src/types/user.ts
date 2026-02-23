import { UserRole, UserStatus } from '../constants';

export interface UserDTO {
  id: string;
  email: string;
  username: string;
  role: UserRole;
  status: UserStatus;
  is_verified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateUserPayload {
  email: string;
  username: string;
  role?: UserRole;
}
