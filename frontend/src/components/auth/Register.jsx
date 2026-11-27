
import React, { useState } from "react";

import {
  TextField,
  Button,
  InputAdornment,
  IconButton
} from "@mui/material";

import PersonOutlinedIcon from "@mui/icons-material/PersonOutlined";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";

import { Link } from "react-router-dom";
import axios from "axios";

function Register() {
  const [userName, setUserName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRegister = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    try {
      setLoading(true);

      const baseURL =
        import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";

      const response = await axios.post(
        `${baseURL}/users/register`,
        {
          userName: userName.trim(),
          email: email.trim(),
          password
        }
      );

      setSuccess(
        typeof response.data === "string"
          ? response.data
          : "Registration successful! Please login."
      );

      setUserName("");
      setEmail("");
      setPassword("");
      setConfirmPassword("");

    } catch (err) {
      console.error("Registration error:", err);

      const responseData = err.response?.data;

      const message =
        typeof responseData === "string"
          ? responseData
          : responseData?.message ||
            "Registration failed. Please try again.";

      setError(message);

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="register-container">

      <h1>Create Your Account</h1>

      <p className="auth-subtitle">
        Join DMart and start shopping today
      </p>

      <form className="auth-form" onSubmit={handleRegister}>

        {/* Username */}
        <label htmlFor="register-username">
          Username
        </label>

        <TextField
          id="register-username"
          name="userName"
          fullWidth
          placeholder="Choose a username"
          value={userName}
          onChange={(e) => {
            setUserName(e.target.value);
            setError("");
            setSuccess("");
          }}
          autoComplete="username"
          required
          slotProps={{
            htmlInput: {
              maxLength: 50
            },
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <PersonOutlinedIcon />
                </InputAdornment>
              )
            }
          }}
        />

        {/* Email */}
        <label htmlFor="register-email">
          Email Address
        </label>

        <TextField
          id="register-email"
          name="email"
          type="email"
          fullWidth
          placeholder="Enter your email address"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setError("");
            setSuccess("");
          }}
          autoComplete="email"
          required
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <EmailOutlinedIcon />
                </InputAdornment>
              )
            }
          }}
        />

        {/* Password */}
        <label htmlFor="register-password">
          Password
        </label>

        <TextField
          id="register-password"
          name="password"
          fullWidth
          type={showPassword ? "text" : "password"}
          placeholder="Create a password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            setError("");
          }}
          autoComplete="new-password"
          required
          slotProps={{
            htmlInput: {
              minLength: 8
            },
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <LockOutlinedIcon />
                </InputAdornment>
              ),
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    type="button"
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    onClick={() =>
                      setShowPassword((prev) => !prev)
                    }
                    edge="end"
                  >
                    {showPassword ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </InputAdornment>
              )
            }
          }}
        />

        {/* Confirm Password */}
        <label htmlFor="confirm-password">
          Confirm Password
        </label>

        <TextField
          id="confirm-password"
          name="confirmPassword"
          fullWidth
          type={showConfirmPassword ? "text" : "password"}
          placeholder="Re-enter your password"
          value={confirmPassword}
          onChange={(e) => {
            setConfirmPassword(e.target.value);
            setError("");
          }}
          autoComplete="new-password"
          required
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <LockOutlinedIcon />
                </InputAdornment>
              ),
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    type="button"
                    aria-label={
                      showConfirmPassword
                        ? "Hide password"
                        : "Show password"
                    }
                    onClick={() =>
                      setShowConfirmPassword((prev) => !prev)
                    }
                    edge="end"
                  >
                    {showConfirmPassword
                      ? <VisibilityOff />
                      : <Visibility />}
                  </IconButton>
                </InputAdornment>
              )
            }
          }}
        />

        {/* API Feedback */}
        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}

        {success && (
          <p className="auth-success" role="status">
            {success}
          </p>
        )}

        {/* Register Button */}
        <Button
          type="submit"
          variant="contained"
          fullWidth
          className="auth-button"
          disabled={loading}
        >
          {loading ? "Creating Account..." : "Create Account"}
        </Button>

      </form>

      {/* Login Navigation */}
      <div className="auth-switch">
        Already have an account?{" "}
        <Link to="/login">Login here</Link>
      </div>

    </div>
  );
}

export default Register;
