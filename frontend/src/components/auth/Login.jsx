
import React, { useState } from "react";
import {
  TextField,
  Button,
  InputAdornment,
  IconButton,
  Checkbox,
  FormControlLabel
} from "@mui/material";

import PersonOutlinedIcon from "@mui/icons-material/PersonOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";

import { Link, useNavigate } from "react-router-dom";
import axios from "axios";

function Login() {
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (event) => {
    event.preventDefault();

    setError("");

    if (!username.trim() || !password) {
      setError("Please enter your username and password.");
      return;
    }

    try {
      setLoading(true);

      const baseURL =
        import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";

      const response = await axios.post(
        `${baseURL}/auth/login`,
        null,
        {
          params: {
            username: username.trim(),
            password
          }
        }
      );

      const token =
        typeof response.data === "string"
          ? response.data
          : response.data?.token;

      if (!token) {
        throw new Error("JWT token was not received from the server.");
      }

      // Remove any previously stored token
      localStorage.removeItem("token");
      sessionStorage.removeItem("token");

      // Store JWT according to Remember Me selection
      const storage = rememberMe ? localStorage : sessionStorage;
      storage.setItem("token", token);

      console.log("Login successful. JWT received.");

      // Redirect to homepage
      navigate("/home", { replace: true });

    } catch (err) {
      console.error("Login error:", err);

      if (err.response?.status === 401) {
        setError("Invalid username or password.");
      } else {
        setError(
          err.response?.data?.message ||
          err.message ||
          "Unable to login. Please try again."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">

      <h1>Welcome Back</h1>

      <p className="auth-subtitle">
        Login to your DMart account
      </p>

      <form className="auth-form" onSubmit={handleLogin}>

        {/* Username */}
        <label htmlFor="username">Username</label>

        <TextField
          id="username"
          name="username"
          fullWidth
          variant="outlined"
          placeholder="Enter your username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoComplete="username"
          required
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <PersonOutlinedIcon />
                </InputAdornment>
              )
            }
          }}
        />

        {/* Password */}
        <label htmlFor="password">Password</label>

        <TextField
          id="password"
          name="password"
          fullWidth
          variant="outlined"
          type={showPassword ? "text" : "password"}
          placeholder="Enter your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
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
                      showPassword ? "Hide password" : "Show password"
                    }
                    onClick={() => setShowPassword((prev) => !prev)}
                    edge="end"
                  >
                    {showPassword ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </InputAdornment>
              )
            }
          }}
        />

        {/* Login options */}
        <div className="login-options">

          <FormControlLabel
            control={
              <Checkbox
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
            }
            label="Remember me"
          />

          <span className="forgot-password">
            Forgot password?
          </span>

        </div>

        {/* API error feedback */}
        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}

        {/* Login button */}
        <Button
          type="submit"
          variant="contained"
          fullWidth
          className="auth-button"
          disabled={loading}
        >
          {loading ? "Logging in..." : "Login"}
        </Button>

      </form>

      {/* Register navigation */}
      <div className="auth-switch">
        Don't have an account?{" "}
        <Link to="/register">Register here</Link>
      </div>

    </div>
  );
}

export default Login;
