import { useState } from 'react';
import { LoginInput, RegisterInput, ForgotPasswordInput } from '../schema/auth.schema';

export const useAuth = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const login = async (data: LoginInput) => {
    setIsLoading(true);
    setError(null);
    try {
      console.log('Login data:', data);
      await new Promise((resolve) => setTimeout(resolve, 1500));
      alert('Login successful!');
      return true;
    } catch (err) {
      setError('Invalid email or password. Please try again.');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (data: RegisterInput) => {
    setIsLoading(true);
    setError(null);
    try {
      console.log('Register data:', data);
      await new Promise((resolve) => setTimeout(resolve, 1500));
      alert('Registration successful! You can now sign in.');
      return true;
    } catch (err) {
      setError('Registration failed. Email might already be in use.');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const forgotPassword = async (data: ForgotPasswordInput) => {
    setIsLoading(true);
    setError(null);
    try {
      console.log('Forgot password for:', data.email);
      await new Promise((resolve) => setTimeout(resolve, 1500));
      alert('Recovery instructions sent to your email!');
      return true;
    } catch (err) {
      setError("We couldn't find an account with that email address.");
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  return {
    login,
    register,
    forgotPassword,
    isLoading,
    error,
  };
};
